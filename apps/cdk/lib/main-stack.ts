import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import { BlockPublicAccess, Bucket, BucketEncryption, ObjectOwnership } from 'aws-cdk-lib/aws-s3';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { GeoRestriction } from 'aws-cdk-lib/aws-cloudfront';
import { ICertificate } from 'aws-cdk-lib/aws-certificatemanager';
import { HostedZone } from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';
import { Database } from './constructs/database';
import { Webapp } from './constructs/webapp';
import { EdgeFunction } from './constructs/cf-lambda-furl-service/edge-function';
import { EventBus } from './constructs/event-bus/';
import { DsqlMigrator } from './constructs/dsql-migrator/';
import type { CustomDomain } from './us-east-1-stack';

interface MainStackProps extends StackProps {
  /**
   * Unused since the webapp moved to a Web Function (CloudFront rejects Lambda@Edge origin triggers
   * on its always-amz-auth origins). Still created in the us-east-1 stack: deleting it in the same
   * deploy that detaches it fails while CloudFront still has replicas. Remove it in a later deploy.
   */
  readonly signPayloadHandler: EdgeFunction;

  /**
   * ARN of a WAF Web ACL (scope=CLOUDFRONT, created in us-east-1). Required to enroll in the
   * CloudFront flat-rate (Free) pricing plan.
   *
   * @default No Web ACL is associated (pay-as-you-go).
   */
  readonly webAclId?: string;

  /**
   * @default No geographic restriction.
   */
  readonly geoRestriction?: GeoRestriction;

  /**
   * @default 'us.amazon.nova-lite-v1:0'
   */
  readonly translateModelId?: string;

  /**
   * @default 'us.amazon.nova-pro-v1:0'
   */
  readonly summaryModelId?: string;

  /**
   * Email that receives an AWS Budgets alert. The budget is skipped when unset.
   *
   * @default no budget
   */
  readonly budgetEmail?: string;

  /**
   * @default 20
   */
  readonly budgetUsd?: number;

  /**
   * Serve the site at this domain. `certificate` (from the us-east-1 stack) is required with it.
   *
   * @default CloudFront's default domain only
   */
  readonly customDomain?: CustomDomain;
  readonly certificate?: ICertificate;
}

export class MainStack extends Stack {
  constructor(scope: Construct, id: string, props: MainStackProps) {
    super(scope, id, {
      description: 'CDK Lovers session platform (based on serverless-full-stack-webapp-starter-kit)',
      ...props,
    });

    const accessLogBucket = new Bucket(this, 'AccessLogBucket', {
      encryption: BucketEncryption.S3_MANAGED,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      objectOwnership: ObjectOwnership.OBJECT_WRITER,
      autoDeleteObjects: true,
      // Request paths include attendees' MCP tokens (/api/mcp/<token>) and every line has a viewer
      // IP; keep them only as long as the event needs them for troubleshooting.
      lifecycleRules: [{ expiration: Duration.days(7) }],
    });

    const database = new Database(this, 'Database');
    const eventBus = new EventBus(this, 'EventBus');

    // Signs the passphrase / admin cookies and salts the anonymous browser-id hashes.
    const signingKey = new Secret(this, 'SigningKey', {
      generateSecretString: { passwordLength: 48, excludePunctuation: true },
      removalPolicy: RemovalPolicy.DESTROY,
    });
    const adminPassword = new Secret(this, 'AdminPassword', {
      generateSecretString: { passwordLength: 20, excludePunctuation: true },
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // Bearer token for the admin tools of the MCP endpoint (/api/mcp). Only readable with AWS
    // credentials of this account; rotate it to revoke.
    const mcpAdminToken = new Secret(this, 'McpAdminToken', {
      generateSecretString: { passwordLength: 48, excludePunctuation: true },
      removalPolicy: RemovalPolicy.DESTROY,
    });

    if (props.customDomain && !props.certificate) {
      throw new Error('customDomain needs the us-east-1 certificate');
    }
    const hostedZone = props.customDomain
      ? HostedZone.fromHostedZoneAttributes(this, 'HostedZone', {
          hostedZoneId: props.customDomain.hostedZoneId,
          zoneName: props.customDomain.domainName,
        })
      : undefined;

    const webapp = new Webapp(this, 'Webapp', {
      database,
      accessLogBucket,
      eventBus,
      signingKey,
      adminPassword,
      mcpAdminToken,
      translateModelId: props.translateModelId ?? 'us.amazon.nova-lite-v1:0',
      summaryModelId: props.summaryModelId ?? 'us.amazon.nova-pro-v1:0',
      webAclId: props.webAclId,
      geoRestriction: props.geoRestriction,
      hostedZone,
      certificate: props.certificate,
    });

    new DsqlMigrator(this, 'DsqlMigrator', { database });

    if (props.budgetEmail) {
      new CfnBudget(this, 'Budget', {
        budget: {
          budgetType: 'COST',
          timeUnit: 'MONTHLY',
          budgetLimit: { amount: props.budgetUsd ?? 20, unit: 'USD' },
        },
        notificationsWithSubscribers: [50, 100].map((threshold) => ({
          notification: {
            notificationType: 'ACTUAL',
            comparisonOperator: 'GREATER_THAN',
            threshold,
            thresholdType: 'PERCENTAGE',
          },
          subscribers: [{ subscriptionType: 'EMAIL', address: props.budgetEmail! }],
        })),
      });
    }

    new CfnOutput(this, 'FrontendDomainName', { value: webapp.baseUrl });
    new CfnOutput(this, 'AdminPasswordCommand', {
      value: `aws secretsmanager get-secret-value --region ${this.region} --secret-id ${adminPassword.secretName} --query SecretString --output text`,
    });
    new CfnOutput(this, 'McpAdminTokenCommand', {
      value: `aws secretsmanager get-secret-value --region ${this.region} --secret-id ${mcpAdminToken.secretName} --query SecretString --output text`,
    });
  }
}
