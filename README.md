# CDK Lovers 💜

AWS re:Invent のコミュニティセッション「CDK Lovers」専用の Web サイトです。参加者が CDK の「好き / つらい / こうしてほしい」を付箋のように投稿し、全員の意見をひとつのボードで共有して、最後に CDK チームへスクリーンで直接フィードバックしました。

> **アーカイブモード**: セッション（11/30・12/2）は終了しました。いまのサイトは閲覧専用のアーカイブです。管理画面と MCP サーバーは廃止し、投稿・+1・編集・削除・参加・プロフィール登録はできません。各回のボード・参加者・スクリーンはそのまま見られます。

[aws-samples/serverless-full-stack-webapp-starter-kit](https://github.com/aws-samples/serverless-full-stack-webapp-starter-kit) をベースにしています（MIT-0）。

## できること

| 画面       | URL                    | 内容                                                                      |
| ---------- | ---------------------- | ------------------------------------------------------------------------- |
| トップ     | `/`                    | 参加のお礼と、各回へのリンク                                              |
| ボード     | `/s/<id>`              | 付箋の一覧（閲覧のみ）。カテゴリで絞り込み、+1 順の並べ替え、原文切り替え |
| 参加者     | `/s/<id>/people`       | 名前・ひとこと・LinkedIn / X / GitHub のカード一覧（回ごと）              |
| スクリーン | `/s/<id>/screen`       | 投影用の表示。カテゴリ別・+1 順、AI まとめ。`?lang=ja` で日本語表示       |
| 構成       | `/s/<id>/architecture` | イベント中のサイトの構成図（日英）                                        |

- 意見は匿名で表示します。保存されているのはブラウザごとのランダム ID のハッシュだけで、用途（意見 / +1 / プロフィール）ごとに salt を変えているので、意見とプロフィールは紐づきません。

## 構成

イベント中の構成です。アーカイブ化で AppSync Events・Bedrock・管理者用シークレットは外し、いまは CloudFront → Lambda Web Function → Aurora DSQL の読み取りだけが残っています。アプリ内の「構成 / Architecture」タブ（`/s/<id>/architecture`）でも、同じ図を日英で見られます。

![CDK Lovers の構成図](apps/webapp/public/architecture-ja.svg)

英語版: [architecture-en.svg](apps/webapp/public/architecture-en.svg)

- Next.js (App Router) を Lambda Web Function で動かし、CloudFront から OAC（origin type `lambda`、SigV4 署名）で IAM 認証のエンドポイントを呼びます。Web Function は 1 つの環境が同時に多くのリクエストをさばくので、30 人以上が一斉にアクセスしてもスロットリングされません。CDK の L2 はまだないので、`CfnWebFunction` / `CfnWebFunctionRevision` / `CfnWebFunctionEndpoint` の L1 で書いています（`apps/cdk/lib/constructs/webapp.ts`）
- `/_next/static/*` だけ CloudFront でキャッシュし、それ以外はキャッシュしません
- Aurora DSQL + Drizzle ORM（`cdk destroy` で削除されるよう `RemovalPolicy.DESTROY`）。マイグレーションはデプロイ時に Trigger から Lambda で流します
- AppSync Events: ブラウザは API キーで購読のみ、発行は Lambda から IAM で。会場 Wi-Fi が切れても 10 秒ごとのポーリングで追いつきます
- Amazon Bedrock: 翻訳 `us.amazon.nova-lite-v1:0`、まとめ `us.amazon.nova-pro-v1:0`（デプロイ時に変更可）
- MCP サーバー（`/api/mcp`）は画面と同じ関数・同じロジックで動きます（下記）
- Secrets Manager: 管理者パスワード、署名鍵、MCP 管理者トークン（デプロイ時に自動生成）
- スタックは 2 つです。メインの `CdkLoverStack`（us-west-2）と、CloudFront 用の ACM 証明書を発行する `CdkLoverUsEast1Stack`（us-east-1）。証明書は `crossRegionReferences` で受け渡します
- VPC と WAF は使っていません（一時的なイベントサイトでアイドルコストを避けるため）。CloudFront は従量課金です
- 以前ペイロード署名に使っていた Lambda@Edge（`SignPayloadHandler`）は、Web Function のオリジンでは CloudFront が受け付けないため外しました。CloudFront のレプリカ削除を待つため、関数自体はまだ us-east-1 のスタックに残っています

## synth 時のチェック

`cdk synth` / `cdk deploy` のたびに次の 2 つが走ります（`apps/cdk/bin/cdk.ts`）。

- [cdk-preflight](https://github.com/badmintoncryer/cdk-preflight): デプロイ途中で失敗すると分かっているテンプレートを synth の時点で止めます。
- [cfn-idle-cost](https://github.com/badmintoncryer/cfn-idle-cost): アクセスゼロでもかかる月額（アイドルコスト）を表示し、`budgetUsd`（既定 $20）を超えたら synth を失敗させます。1 ドル/月以上のリソースは警告として出ます。WAF は付けていないので、現状のアイドルコストは Secrets Manager の 1 本分（約 $0.40/月）だけです。

## デプロイ

前提: Node.js 22+、pnpm 10、AWS CLI の認証、デプロイ先アカウントで `cdk bootstrap` 済み（us-east-1 と us-west-2 の両方）。

pnpm は `package.json` の `packageManager` に書いた 10.34.4 を使います。別のメジャー（pnpm 12 など）が先に見つかると `ERR_PNPM_BAD_PM_VERSION` で止まるので、次のどれかで合わせてください。

- mise: リポジトリ直下の `mise.toml` が pnpm 10.34.4 と Node.js 22 を指定しています。初回だけ `mise trust && mise install` を実行します。
- corepack: `corepack enable && corepack prepare pnpm@10.34.4 --activate`

`pnpm -v` が `10.34.4` を返せば準備完了です。`cdk.json` の app コマンドは pnpm を経由しない（`npx ts-node`）ので、`./node_modules/.bin/cdk` を直接呼んでも同じように動きます。

```bash
pnpm install
cd apps/cdk
# 予算アラートを付ける場合は -c budgetEmail=you@example.com（任意）
pnpm exec cdk deploy --all   # メインのスタックは us-west-2 固定（変えるなら -c region=...）
```

出力の `FrontendDomainName` がサイトの URL です。

### カスタムドメイン

`apps/cdk/cdk.json` の `domainName` と `hostedZoneId` で、サイトを独自ドメイン（現在は `https://cdk-lovers.appnao.com`）で配信します。us-east-1 のスタックで ACM 証明書（DNS 検証）を発行し、メインのスタックで CloudFront に別名と Route 53 のエイリアスレコードを付けます。`*.cloudfront.net` の URL もそのまま使えます。

ホストゾーンは `domainName` と同じ名前でデプロイ先アカウントに置きます。親ドメインが別アカウントにある場合は、先にゾーンを作って親ゾーンに NS レコードで委任してください（委任前にデプロイすると証明書の検証で止まります）。

```bash
AWS_PROFILE=<deploy> aws route53 create-hosted-zone --name cdk-lovers.example.com --caller-reference $(date +%s)
# 返ってきた 4 つの NS を、親ゾーン（example.com）に cdk-lovers.example.com の NS レコードとして追加
```

独自ドメインなしでデプロイするときは `-c domainName= -c hostedZoneId=` を付けます。

ドメインを変えるときは、先にメインのスタックだけを独自ドメインなしでデプロイし、古い証明書を CloudFront から外してから全体をデプロイします。CloudFront が使っている証明書は削除できないためです。あわせて `us-east-1-stack.ts` の証明書のコンストラクト ID も変えてください。リージョン間参照の値は、名前が同じままだと更新されません。

```bash
pnpm exec cdk deploy CdkLoverStack --exclusively -c domainName= -c hostedZoneId=
pnpm exec cdk deploy --all
```

## 撤去

```bash
cd apps/cdk
pnpm exec cdk destroy --all
```

DSQL クラスタ、シークレット、ログ、S3 バケットまで消えます。カスタムドメインのホストゾーンと親ゾーンの NS レコードはスタックの外で作ったものなので残ります（ゾーンは月 $0.50）。例外として、CloudFront の仕様上 Lambda@Edge の関数バージョンは数時間後に手動削除が必要です（us-east-1 の Lambda コンソールで名前に `SignPayloadHandler` を含む関数を削除）。

## ローカル開発

```bash
cp apps/webapp/.env.local.example apps/webapp/.env.local
# DSQL の代わりに素の PostgreSQL も使えます: DATABASE_URL=postgres://...
# （その場合 migrations/*.sql の "INDEX ASYNC" を "INDEX" にして流してください）
cd apps/webapp && pnpm run dev
```

## テスト

```bash
pnpm -r run check:ci
pnpm -r run test:unit
cd apps/webapp && pnpm run build
```
