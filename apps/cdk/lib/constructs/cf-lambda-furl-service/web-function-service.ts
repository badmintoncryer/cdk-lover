import { Construct } from 'constructs';
import { Aws, Duration } from 'aws-cdk-lib';
import { CfnResourcePolicy } from 'aws-cdk-lib/aws-lambda';
import {
  AllowedMethods,
  CachePolicy,
  CfnDistribution,
  CfnOriginAccessControl,
  Distribution,
  type FunctionAssociation,
  GeoRestriction,
  OriginProtocolPolicy,
  OriginRequestPolicy,
  SecurityPolicyProtocol,
} from 'aws-cdk-lib/aws-cloudfront';
import { HttpOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { AaaaRecord, ARecord, IHostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53';
import { CloudFrontTarget } from 'aws-cdk-lib/aws-route53-targets';
import { ICertificate } from 'aws-cdk-lib/aws-certificatemanager';
import { Bucket } from 'aws-cdk-lib/aws-s3';
import { AwsCustomResource, PhysicalResourceId, AwsCustomResourcePolicy } from 'aws-cdk-lib/custom-resources';

export interface CloudFrontWebFunctionServiceProps {
  functionArn: string;
  endpointArn: string;
  /** The IamAuth endpoint's domain (`*.lambda-web.<region>.on.aws`). */
  endpointDomainName: string;
  /** Changes on every code or config deploy; drives the CloudFront invalidation. */
  revisionId: string;

  /**
   * This should be unique across the app
   */
  serviceName: string;

  /**
   * Route 53 hosted zone for custom domain (served at its apex).
   *
   * @default No custom domain. CloudFront's default domain will be used.
   */
  hostedZone?: IHostedZone;
  /**
   * ACM certificate for custom domain (must be in us-east-1 for CloudFront).
   *
   * @default No custom domain.
   */
  certificate?: ICertificate;
  accessLogBucket: Bucket;

  /**
   * ARN of a WAF Web ACL (scope=CLOUDFRONT, must be created in us-east-1). Required to enroll the
   * distribution in a CloudFront flat-rate pricing plan.
   *
   * @default No Web ACL is associated (pay-as-you-go).
   */
  webAclId?: string;

  /**
   * @default No geographic restriction.
   */
  geoRestriction?: GeoRestriction;

  /**
   * @default none
   */
  functionAssociations?: FunctionAssociation[];

  /**
   * @default true
   */
  enableIpv6?: boolean;
}

/** CloudFront in front of a Lambda Web Function endpoint, signed with OAC. */
export class CloudFrontWebFunctionService extends Construct {
  public readonly url: string;
  public readonly domainName: string;

  constructor(scope: Construct, id: string, props: CloudFrontWebFunctionServiceProps) {
    super(scope, id);
    const { hostedZone, certificate, accessLogBucket, enableIpv6 } = props;

    const origin = new HttpOrigin(props.endpointDomainName, {
      protocolPolicy: OriginProtocolPolicy.HTTPS_ONLY,
      connectionTimeout: Duration.seconds(6),
      readTimeout: Duration.seconds(60),
    });
    const oac = new CfnOriginAccessControl(this, 'OriginAccessControl', {
      originAccessControlConfig: {
        name: `${Aws.STACK_NAME}-${props.serviceName}`.slice(0, 64),
        originAccessControlOriginType: 'lambda',
        // CloudFront rejects any other signing behavior for Web Function origins.
        signingBehavior: 'always-amz-auth',
        signingProtocol: 'sigv4',
      },
    });

    // Same caching as the Function URL setup this replaced (flat-rate plans allow only managed
    // cache policies): nothing dynamic is cached, /_next/static/* is cached at the edge. No
    // payload-signing Lambda@Edge: CloudFront rejects origin triggers on always-amz-auth origins.

    const domainName = hostedZone ? hostedZone.zoneName : undefined;
    const distribution = new Distribution(this, 'Resource', {
      comment: `CloudFront for ${props.serviceName}`,
      defaultBehavior: {
        origin,
        cachePolicy: CachePolicy.CACHING_DISABLED,
        allowedMethods: AllowedMethods.ALLOW_ALL,
        originRequestPolicy: OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        functionAssociations: props.functionAssociations,
      },
      additionalBehaviors: {
        '/_next/static/*': {
          origin,
          cachePolicy: CachePolicy.CACHING_OPTIMIZED,
          allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
          originRequestPolicy: OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          functionAssociations: props.functionAssociations,
        },
      },
      logBucket: accessLogBucket,
      logFilePrefix: `${props.serviceName}/`,
      ...(domainName ? { certificate, domainNames: [domainName] } : {}),
      ...(props.webAclId ? { webAclId: props.webAclId } : {}),
      ...(props.geoRestriction ? { geoRestriction: props.geoRestriction } : {}),
      minimumProtocolVersion: SecurityPolicyProtocol.TLS_V1_2_2021,
      enableIpv6,
    });
    // HttpOrigin has no OAC option; both behaviors share this single origin.
    (distribution.node.defaultChild as CfnDistribution).addPropertyOverride(
      'DistributionConfig.Origins.0.OriginAccessControlId',
      oac.attrId,
    );

    new CfnResourcePolicy(this, 'InvokePolicy', {
      resourceArn: props.functionArn,
      policyDocument: {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'AllowCloudFront',
            Effect: 'Allow',
            Principal: { Service: 'cloudfront.amazonaws.com' },
            Action: 'lambda:InvokeWebFunctionEndpoint',
            Resource: props.endpointArn,
            // Not this distribution's ARN: that would make the policy wait for the distribution
            // update, and edges that already use the new origin got 403 for ~30 s in between.
            Condition: {
              StringEquals: { 'AWS:SourceAccount': Aws.ACCOUNT_ID },
              ArnLike: { 'AWS:SourceArn': `arn:${Aws.PARTITION}:cloudfront::${Aws.ACCOUNT_ID}:distribution/*` },
            },
          },
        ],
      },
    });

    if (hostedZone) {
      new ARecord(this, 'Record', {
        zone: hostedZone,
        target: RecordTarget.fromAlias(new CloudFrontTarget(distribution)),
      });
      if (enableIpv6 !== false) {
        new AaaaRecord(this, 'AaaaRecord', {
          zone: hostedZone,
          target: RecordTarget.fromAlias(new CloudFrontTarget(distribution)),
        });
      }
    }

    // Invalidate CloudFront when a new revision is deployed.
    new AwsCustomResource(this, 'CloudFrontInvalidation', {
      onUpdate: {
        service: 'cloudfront',
        action: 'createInvalidation',
        parameters: {
          DistributionId: distribution.distributionId,
          InvalidationBatch: {
            CallerReference: props.revisionId,
            Paths: { Quantity: 1, Items: ['/*'] },
          },
        },
        physicalResourceId: PhysicalResourceId.of('invalidation'),
      },
      policy: AwsCustomResourcePolicy.fromSdkCalls({ resources: [distribution.distributionArn] }),
    });

    this.domainName = domainName ?? distribution.domainName;
    this.url = `https://${this.domainName}`;
  }
}
