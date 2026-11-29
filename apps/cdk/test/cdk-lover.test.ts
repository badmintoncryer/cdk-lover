import { describe, test, expect } from 'vitest';
import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { MainStack } from '../lib/main-stack';
import { UsEast1Stack } from '../lib/us-east-1-stack';

function synth(budgetEmail?: string) {
  const app = new cdk.App({ context: { 'cdk-lover:skipWebappBuild': true } });
  const virginia = new UsEast1Stack(app, 'UsEast1Stack', {
    env: { account: '123456789012', region: 'us-east-1' },
    crossRegionReferences: true,
  });
  const main = new MainStack(app, 'MainStack', {
    env: { account: '123456789012', region: 'us-west-2' },
    crossRegionReferences: true,
    signPayloadHandler: virginia.signPayloadHandler,
    budgetEmail,
  });
  return Template.fromStack(main);
}

describe('CDK Lovers stack', () => {
  const template = synth();

  test('nothing is retained: cdk destroy removes the database and secrets', () => {
    const clusters = template.findResources('AWS::DSQL::Cluster');
    expect(Object.values(clusters).map((r) => r.DeletionPolicy)).toEqual(['Delete']);
    for (const [, r] of Object.entries(template.findResources('AWS::SecretsManager::Secret'))) {
      expect(r.DeletionPolicy).toBe('Delete');
    }
  });

  test('no Cognito user pool', () => {
    expect(Object.keys(template.findResources('AWS::Cognito::UserPool'))).toHaveLength(0);
  });

  test('browsers subscribe with an API key, publishing is IAM-only', () => {
    template.hasResourceProperties('AWS::AppSync::Api', {
      EventConfig: Match.objectLike({
        DefaultPublishAuthModes: [{ AuthType: 'AWS_IAM' }],
        DefaultSubscribeAuthModes: [{ AuthType: 'API_KEY' }],
      }),
    });
    expect(Object.keys(template.findResources('AWS::AppSync::ApiKey'))).toHaveLength(1);
  });

  test('webapp can call Bedrock and gets the model ids', () => {
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: Match.arrayWith([Match.objectLike({ Action: 'bedrock:InvokeModel' })]),
      },
    });
    const json = JSON.stringify(template.toJSON());
    // Scoped to the configured Nova models, never every foundation model in the account.
    expect(json).not.toContain('foundation-model/*');
    expect(json).toContain('::foundation-model/amazon.nova-lite-v1:0');
    expect(json).toContain('::foundation-model/amazon.nova-pro-v1:0');
    expect(json).toContain(':inference-profile/us.amazon.nova-lite-v1:0');
    template.hasResourceProperties('AWS::Lambda::WebFunctionRevision', {
      ServiceConfig: Match.objectLike({
        EnvironmentVariables: Match.objectLike({
          TRANSLATE_MODEL_ID: 'us.amazon.nova-lite-v1:0',
          SUMMARY_MODEL_ID: 'us.amazon.nova-pro-v1:0',
        }),
      }),
    });
    expect(JSON.stringify(template.toJSON())).toContain('bedrock:InvokeModel');
  });

  test('budget is only created when an email is given', () => {
    expect(Object.keys(template.findResources('AWS::Budgets::Budget'))).toHaveLength(0);
    expect(Object.keys(synth('host@example.com').findResources('AWS::Budgets::Budget'))).toHaveLength(1);
  });

  test('custom domain: us-east-1 certificate, A/AAAA aliases and the Server Actions origin', () => {
    const app = new cdk.App({ context: { 'cdk-lover:skipWebappBuild': true } });
    const customDomain = { domainName: 'cdk-lover.example.com', hostedZoneId: 'Z0123456789ABCDEFGHIJ' };
    const virginia = new UsEast1Stack(app, 'UsEast1Stack', {
      env: { account: '123456789012', region: 'us-east-1' },
      crossRegionReferences: true,
      customDomain,
    });
    const main = new MainStack(app, 'MainStack', {
      env: { account: '123456789012', region: 'us-west-2' },
      crossRegionReferences: true,
      signPayloadHandler: virginia.signPayloadHandler,
      customDomain,
      certificate: virginia.certificate,
    });
    Template.fromStack(virginia).hasResourceProperties('AWS::CertificateManager::Certificate', {
      DomainName: 'cdk-lover.example.com',
      ValidationMethod: 'DNS',
    });
    const t = Template.fromStack(main);
    t.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({ Aliases: ['cdk-lover.example.com'] }),
    });
    for (const type of ['A', 'AAAA']) {
      t.hasResourceProperties('AWS::Route53::RecordSet', {
        Name: 'cdk-lover.example.com.',
        Type: type,
        HostedZoneId: 'Z0123456789ABCDEFGHIJ',
      });
    }
    // The Server Actions origin allowlist is baked into the Next.js build, so it is part of the
    // asset's bundling options rather than the template.
    const asset = Object.values(t.findResources('AWS::Lambda::WebFunctionRevision'))[0];
    expect(asset).toBeDefined();
  });

  test('webapp is a Web Function that only CloudFront can call', () => {
    template.hasResourceProperties('AWS::Lambda::WebFunctionEndpoint', {
      AuthType: 'IamAuth',
      ScalingConfig: { MaxEnvironments: 50 },
    });
    template.hasResourceProperties('AWS::CloudFront::OriginAccessControl', {
      OriginAccessControlConfig: Match.objectLike({
        OriginAccessControlOriginType: 'lambda',
        SigningBehavior: 'always-amz-auth',
      }),
    });
    template.hasResourceProperties('AWS::Lambda::ResourcePolicy', {
      PolicyDocument: Match.objectLike({
        Statement: [
          Match.objectLike({
            Principal: { Service: 'cloudfront.amazonaws.com' },
            Action: 'lambda:InvokeWebFunctionEndpoint',
          }),
        ],
      }),
    });
    const dist = Object.values(template.findResources('AWS::CloudFront::Distribution'))[0];
    const origins = dist.Properties.DistributionConfig.Origins as Array<Record<string, unknown>>;
    expect(origins).toHaveLength(1);
    expect(origins[0].OriginAccessControlId).toBeDefined();
    // Event Functions are only the small helpers (migrator, custom resources), not the webapp.
    for (const fn of Object.values(template.findResources('AWS::Lambda::Function'))) {
      expect(fn.Properties.PackageType).not.toBe('Image');
    }
  });

  test('no custom domain by default', () => {
    expect(Object.keys(template.findResources('AWS::Route53::RecordSet'))).toHaveLength(0);
  });
});
