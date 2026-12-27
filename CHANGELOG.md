# Changelog

本書『Rustで作るSchemeインタプリタ』のソースコードリポジトリの変更履歴です。
形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に基づきます。

## [Unreleased]

## [v1.1] - 2026-12-27

書籍『Rustで作るSchemeインタプリタ』Version 1.1 に対応。

### Added
- `BOOK_CHANGES.md` — 書籍の Version 1.0 から 1.1 で直したところの一覧。`README.md` の「本の訂正」からリンク

### Fixed
- `(def)` を評価するとインタプリタがパニックしていた。長さ検査より先に `elems[1]` を
  参照していたのが原因で、`Err` を返すように修正（`eval_define`）
- `(let () ...)` が新しいスコープを作らず、束縛リストが空のときだけ内側の `def` が
  外側へ漏れていた（`eval_let`）
- 単項の `(/ 0)` がゼロ除算エラーにならず `inf` を返していた。検査が第2引数以降しか
  見ていなかった（`apply_builtin` の `"/"`）
- REPL が `Value::Nil` を表示しない問題を修正。`display` の戻り値を隠すつもりの抑制が、
  `(cdr '(1))` や `(list)` が返す**正当な空リストまで握り潰していた**。
  Gauche は同じ入力に `()` を返す
- レキサが全角スペース・NBSP などの Unicode 空白に出会うと無限ループになっていた。
  空白の判定を `c.is_whitespace()` に変更（`tokenize`）。
  回帰テストを追加（ユニットテスト 124個 → 125個）

### Changed
- `(def)`・`(let () ...)`・`(/ 0)` の回帰テストを追加（ユニットテスト 120個 → 124個）。Unicode 空白のテストで 125個
- `repl_nil_not_printed` を `repl_nil_is_printed` に改め、空リスト表示の回帰テストを追加
  （統合テスト 9個 → 10個）
- コメントを整理し、完成コード・章ごとのコード・本の掲載コードで、同じ行に同じコメントを付けた。
  コードは変えていない
- 使い方の起動コマンドを `gosh -l ./mini-eval.scm` に、Gauche のプロンプトの表示を `gosh$` に直した
- バージョンを 1.1.0 にした（`Cargo.toml`。REPL のバナーは `mini-scheme v1.1.0`）
- `chapters/ch08/main.rs` の `main` にある `(if #t "yes" "no")` の文字列を、本の 8.6 と同じ書き方（`\"`）にした。動作は変わらない

## [v1.0] - 2026-04-12

初版リリース。

### Added
- 完成版インタプリタ（`src/main.rs`）— ユニットテスト120個、統合テスト9個を含む
- Schemeメタ循環評価器（`mini-eval.scm`）
- 各章スナップショット（`chapters/ch04`〜`ch11`）— スナップショットテスト37個
- Schemeテスト（`tests/scheme/`）— 50個
- MIT LICENSE
