import { execFileSync } from 'child_process';
import { cpSync, existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { DockerImage, Fn, RemovalPolicy, Stack } from 'aws-cdk-lib';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { CfnWebFunction, CfnWebFunctionEndpoint, CfnWebFunctionRevision } from 'aws-cdk-lib/aws-lambda';
import { ManagedPolicy, PolicyStatement, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { ISecret } from 'aws-cdk-lib/aws-secretsmanager';
import { Asset } from 'aws-cdk-lib/aws-s3-assets';
import { BlockPublicAccess, Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import { BucketDeployment, Source } from 'aws-cdk-lib/aws-s3-deployment';
import { Construct } from 'constructs';
import { GeoRestriction } from 'aws-cdk-lib/aws-cloudfront';
import { IHostedZone } from 'aws-cdk-lib/aws-route53';
import { ICertificate } from 'aws-cdk-lib/aws-certificatemanager';
import { Database } from './database';
import { CloudFrontWebFunctionService } from './cf-lambda-furl-service/web-function-service';
import { EventBus } from './event-bus/';

/** `us.amazon.nova-lite-v1:0` (inference profile) → `amazon.nova-lite-v1:0` (foundation model). */
const foundationModel = (modelId: string) => modelId.replace(/^(us|eu|apac|global)\./, '');

const repoRoot = join(__dirname, '..', '..', '..', '..');

/**
 * Lambda Web Functions tell the server where to listen in AWS_LAMBDA_HTTP_ENDPOINT ("host:port");
 * Next.js standalone reads HOSTNAME and PORT instead.
 */
const ENTRY = `require('node:fs').mkdirSync('/tmp/cache', { recursive: true });
const ep = process.env.AWS_LAMBDA_HTTP_ENDPOINT;
if (ep) {
  const u = new URL(ep.includes('://') ? ep : 'http://' + ep);
  process.env.HOSTNAME = u.hostname;
  process.env.PORT = u.port || '8080';
}
require('./apps/webapp/server.js');
`;

/** Builds the Next.js standalone server as a Web Function package (`webapp.zip` in `outputDir`). */
function buildWebapp(outputDir: string, allowedOriginHost: string) {
  const webapp = join(repoRoot, 'apps', 'webapp');
  const pkg = mkdtempSync(join(tmpdir(), 'cdk-lover-webapp-'));
  // The asset hash skips node_modules, so a checkout that pulled a lockfile bump without
  // reinstalling would ship the old dependencies (production ran Next.js 16.4.3 after the lockfile
  // moved to 16.4.6).
  execFileSync('pnpm', ['install', '--frozen-lockfile'], {
    cwd: repoRoot,
    stdio: ['ignore', process.stderr, process.stderr],
  });
  execFileSync('pnpm', ['exec', 'next', 'build'], {
    cwd: webapp,
    stdio: ['ignore', process.stderr, process.stderr],
    env: { ...process.env, ALLOWED_ORIGIN_HOST: allowedOriginHost, NEXT_TELEMETRY_DISABLED: '1' },
  });
  cpSync(join(webapp, '.next', 'standalone'), pkg, { recursive: true, verbatimSymlinks: true });
  cpSync(join(webapp, '.next', 'static'), join(pkg, 'apps', 'webapp', '.next', 'static'), { recursive: true });
  if (existsSync(join(webapp, 'public'))) {
    cpSync(join(webapp, 'public'), join(pkg, 'apps', 'webapp', 'public'), { recursive: true });
  }
  // sharp is only for next/image, which the app does not use; its binary is for the build host's
  // platform, not the Arm64 runtime.
  for (const dir of ['node_modules/.pnpm', 'apps/webapp/node_modules/.pnpm']) {
    try {
      execFileSync('sh', ['-c', `rm -rf ${join(pkg, dir)}/@img+sharp-*`]);
    } catch {
      // nothing to remove
    }
  }
  // The package is read-only at runtime; Next.js writes its cache under .next/cache.
  const cache = join(pkg, 'apps', 'webapp', '.next', 'cache');
  rmSync(cache, { recursive: true, force: true });
  symlinkSync('/tmp/cache', cache);
  writeFileSync(join(pkg, 'index.js'), ENTRY);
  // Zipped here rather than by CDK, which follows symlinks: pnpm's node_modules layout (and the
  // cache link) only works with the links kept. A single archive in the output is uploaded as is.
  execFileSync('zip', ['-qry', join(outputDir, 'webapp.zip'), '.'], { cwd: pkg });
  rmSync(pkg, { recursive: true, force: true });
}

export interface WebappProps {
  database: Database;
  accessLogBucket: Bucket;
  eventBus: EventBus;
  signingKey: ISecret;
  adminPassword: ISecret;
  mcpAdminToken: ISecret;
  translateModelId: string;
  summaryModelId: string;
  webAclId?: string;
  geoRestriction?: GeoRestriction;
  /** Serve at the apex of this zone (with `certificate`). */
  hostedZone?: IHostedZone;
  certificate?: ICertificate;
  /**
   * Upper bound on Web Function execution environments, a cost guard against runaway traffic.
   * Measured: 30 attendees posting in the same second (each waiting ~1 s on the translation model)
   * hit 429 at 10 environments and passed at 20; idle environments are reclaimed.
   *
   * @default 80
   */
  maxEnvironments?: number;
}

/**
 * The Next.js server as a Lambda Web Function behind CloudFront. A Web Function environment serves
 * many requests at once and is not counted against the account's Lambda concurrency quota, which a
 * new account gets at only 10: with Event Functions (one request per environment) a room of 30
 * phones refreshing together was throttled with 429s.
 */
export class Webapp extends Construct {
  public readonly baseUrl: string;

  constructor(scope: Construct, id: string, props: WebappProps) {
    super(scope, id);

    const { database, eventBus } = props;
    const stack = Stack.of(this);

    // Server Actions check the browser's Origin against these hosts.
    const allowedOriginHost = ['*.cloudfront.net', ...(props.hostedZone ? [props.hostedZone.zoneName] : [])].join(',');

    const skipBuild = this.node.tryGetContext('cdk-lover:skipWebappBuild') === true;
    const asset = new Asset(this, 'Code', {
      path: repoRoot,
      // Only what the webapp build reads goes into the source hash.
      exclude: ['**/node_modules', '**/.next', '.git', '.github', 'apps/cdk', 'apps/db-migrator', '**/*.md'],
      bundling: {
        // Part of the asset hash (the source hash does not see buildWebapp, which lives in apps/cdk).
        // ALLOWED_ORIGIN_HOST is baked into next.config; bump PACKAGE_FORMAT when buildWebapp changes.
        environment: { ALLOWED_ORIGIN_HOST: allowedOriginHost, PACKAGE_FORMAT: 'zip-symlinks-2' },
        // Never used: the local build below always runs or throws.
        image: DockerImage.fromRegistry('public.ecr.aws/docker/library/node:24'),
        local: {
          tryBundle(outputDir) {
            // Template tests synthesize the stack many times; a real Next.js build each time is slow.
            if (skipBuild) writeFileSync(join(outputDir, 'index.js'), '');
            else buildWebapp(outputDir, allowedOriginHost);
            return true;
          },
        },
      },
    });

    // Web Functions read their code from a versioned bucket that grants the Lambda service access;
    // the CDK asset bucket can't be given that policy.
    const codeBucket = new Bucket(this, 'CodeBucket', {
      versioned: true,
      encryption: BucketEncryption.S3_MANAGED,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    codeBucket.addToResourcePolicy(
      new PolicyStatement({
        principals: [new ServicePrincipal('lambda.amazonaws.com')],
        actions: ['s3:GetObject', 's3:GetObjectVersion'],
        resources: [codeBucket.arnForObjects('*')],
        conditions: { StringEquals: { 'aws:SourceAccount': stack.account } },
      }),
    );
    const code = new BucketDeployment(this, 'CodeDeployment', {
      sources: [Source.bucket(asset.bucket, asset.s3ObjectKey)],
      destinationBucket: codeBucket,
      extract: false,
      // Revisions are immutable copies; older zips are not needed once one is built.
      prune: false,
    });

    const role = new Role(this, 'Role', {
      assumedBy: new ServicePrincipal('lambda.amazonaws.com'),
      // With only a grant on the log group below, nothing reached CloudWatch Logs.
      managedPolicies: [ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')],
    });
    database.grantConnect(role);
    eventBus.api.grantPublish(role);
    props.signingKey.grantRead(role);
    props.adminPassword.grantRead(role);
    props.mcpAdminToken.grantRead(role);
    // Only the two configured models. A cross-region inference profile (us.*) routes to the
    // foundation model in any US region, so the foundation-model ARN keeps a region wildcard.
    const modelIds = [...new Set([props.translateModelId, props.summaryModelId])];
    role.addToPolicy(
      new PolicyStatement({
        actions: ['bedrock:InvokeModel'],
        resources: modelIds.flatMap((modelId) => [
          `arn:${stack.partition}:bedrock:*::foundation-model/${foundationModel(modelId)}`,
          ...(modelId === foundationModel(modelId)
            ? []
            : [stack.formatArn({ service: 'bedrock', resource: 'inference-profile', resourceName: modelId })]),
        ]),
      }),
    );

    const functionName = `${stack.stackName}-webapp`.slice(0, 64);
    const logGroup = new LogGroup(this, 'HandlerLogs', {
      logGroupName: `/aws/lambda/web/${functionName}`,
      retention: RetentionDays.THREE_DAYS,
      removalPolicy: RemovalPolicy.DESTROY,
    });
    logGroup.grantWrite(role);

    const fn = new CfnWebFunction(this, 'Function', { functionName });

    const revision = new CfnWebFunctionRevision(this, 'Revision', {
      functionName: fn.ref,
      description: 'CDK Lovers webapp',
      buildConfig: {
        codeConfig: { s3Object: { bucket: codeBucket.bucketName, key: Fn.select(0, code.objectKeys) } },
        runtimeConfig: { runtime: 'nodejs24.x' },
      },
      serviceConfig: {
        executionRoleArn: role.roleArn,
        // CloudFront's origin read timeout is 60 s; the summary model call is the slowest request.
        timeoutSeconds: 180,
        environmentVariables: {
          DSQL_ENDPOINT: database.endpoint,
          EVENT_HTTP_ENDPOINT: eventBus.httpEndpoint,
          EVENT_API_KEY: eventBus.apiKey,
          SIGNING_KEY_SECRET_ARN: props.signingKey.secretArn,
          ADMIN_PASSWORD_SECRET_ARN: props.adminPassword.secretArn,
          MCP_ADMIN_TOKEN_SECRET_ARN: props.mcpAdminToken.secretArn,
          TRANSLATE_MODEL_ID: props.translateModelId,
          SUMMARY_MODEL_ID: props.summaryModelId,
        },
        telemetryConfig: { loggingConfig: { logGroup: logGroup.logGroupName } },
      },
    });
    revision.node.addDependency(role, logGroup);
    // The role's policy must exist before the revision starts environments that use it.
    const policy = role.node.tryFindChild('DefaultPolicy');
    if (policy) revision.node.addDependency(policy);

    const endpoint = new CfnWebFunctionEndpoint(this, 'Endpoint', {
      functionName: fn.ref,
      endpointName: 'main',
      endpointType: 'HomeRegion',
      // Only CloudFront (OAC, SigV4) may call it, like the Function URL before.
      authType: 'IamAuth',
      revisionWeights: [{ revisionId: revision.attrRevisionId, weight: 100 }],
      scalingConfig: { maxEnvironments: props.maxEnvironments ?? 80 },
    });

    const service = new CloudFrontWebFunctionService(this, 'Resource', {
      functionArn: fn.attrFunctionArn,
      endpointArn: endpoint.attrEndpointArn,
      endpointDomainName: endpoint.attrDomainName,
      revisionId: revision.attrRevisionId,
      serviceName: 'Webapp',
      accessLogBucket: props.accessLogBucket,
      webAclId: props.webAclId,
      geoRestriction: props.geoRestriction,
      hostedZone: props.hostedZone,
      certificate: props.certificate,
    });
    this.baseUrl = service.url;
  }
}
