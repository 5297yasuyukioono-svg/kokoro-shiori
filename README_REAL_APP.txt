こころのしおり 実用版メモ

これは静的サイトだけではなく、音声文字起こし用のサーバーを含む構成です。

必要なもの
1. Node.js
2. OpenAI APIキー
3. .env.example を .env にコピーして OPENAI_API_KEY を設定

起動手順
1. npm install
2. npm run build
3. npm start
4. http://localhost:3000 を開く

特徴
- 録音後に /api/transcribe へ音声を送り、OpenAI Audio API の transcriptions エンドポイントで文字起こし
- 話した内容を自動で分類
- 予定候補をGoogleカレンダーへ渡す導線あり
