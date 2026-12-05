# ライトノベル作品ポータル

おすすめのライトノベル作品と、作品選出に協力してくださった方々を紹介するWebサイトです。

## 一般公開サイト

https://kairidayon19.github.io/novel-portal/

## システム構成

- フロントエンド：HTML / CSS / JavaScript
- 公開環境：GitHub Pages
- APIサーバー：Oracle Cloud VPS
- バックエンド：Node.js / TypeScript / Express
- データベース：MariaDB
- ORM：Prisma

## ファイル構成

- index.html：おすすめ作品一覧
- contributors.html：協力者一覧
- app.js：作品一覧の表示・検索・絞り込み
- contributors.js：協力者一覧の表示
- api-config.js：API接続先設定
- style.css：共通スタイル
- images/：画像ファイル

## 公開API

ベースURL：
https://novel-recommend-api.duckdns.org

- GET /api/public/books
- GET /api/public/books/genres
- GET /api/public/contributors

一般公開サイトでは公開用APIのみを使用します。

## 作品情報の更新

作品の追加・編集は申請サイトで行います。

1. 協力者が作品を申請
2. 管理者が申請内容を確認・承認
3. 管理者が本番反映を実行
4. 一般公開サイトに更新内容が反映される

作品情報のみの更新では、GitHubへのコミットや
GitHub Pagesの再デプロイは不要です。

## ソースコードの更新

HTML・CSS・JavaScriptを変更した場合は、
動作確認後に公開用リポジトリへ反映します。

mainブランチへのpushにより、
GitHub Pagesが自動的にデプロイされます。

## 旧システムについて

2026年12月5日にGoogleスプレッドシート・
Google Apps Scriptを利用した構成から、
Oracle Cloud上のAPI・データベースを利用した構成へ移行しました。
