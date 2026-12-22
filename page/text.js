// The page's words in the languages magpie's window has, and the handoff
// prompt the reader copies. English stands in for any other language.
// Written against AIHubMix Cloud 0.1.25 and aihubmix.com/cloud (2026-12-22).
globalThis.CloudText = (() => {
  const T = {
    en: {
      tagline: "The cloud coding agent that works on your machine",
      download: "Download the app",
      copyLink: "Copy download link",
      web: "Open web version",
      copyWeb: "Copy web link",
      flow: ["Start on your computer", "Move to the cloud when you leave", "Check in from your phone"],
      bring: "Bring your current work along",
      from: "Claude Code, Codex",
      guide: "How to import",
      other: "Other agents",
      copyPrompt: "Copy handoff prompt",
      copied: "Copied",
      next: "Send it to your current agent, then paste its handoff into AIHubMix Cloud.",
      note: "Free to download. Running tasks needs Plus.",
      plus: "See Plus",
      linkCopied: "Link copied. Paste it into your browser.",
      failed: "Couldn't copy. Select the text below:",
    },
    zh: {
      tagline: "云端 Coding Agent，就在你的电脑上",
      download: "下载客户端",
      copyLink: "复制下载链接",
      web: "打开网页版",
      copyWeb: "复制网页版链接",
      flow: ["在电脑上开工", "离开时转到云主机", "用手机看进度"],
      bring: "手上的任务也能带过来",
      from: "Claude Code、Codex",
      guide: "查看导入方法",
      other: "其他 Agent",
      copyPrompt: "复制交接提示词",
      copied: "已复制",
      next: "发给你正在用的 Agent，再把它写的交接贴进 AIHubMix Cloud。",
      note: "免费下载，运行任务需要 Plus。",
      plus: "了解 Plus",
      linkCopied: "链接已复制，粘贴到浏览器打开。",
      failed: "复制失败，请手动选中下面的内容：",
    },
    "zh-TW": {
      tagline: "雲端 Coding Agent，就在你的電腦上",
      download: "下載應用程式",
      copyLink: "複製下載連結",
      web: "開啟網頁版",
      copyWeb: "複製網頁版連結",
      flow: ["在電腦上開工", "離開時轉到雲端主機", "用手機看進度"],
      bring: "手上的任務也能帶過來",
      from: "Claude Code、Codex",
      guide: "查看匯入方法",
      other: "其他 Agent",
      copyPrompt: "複製交接提示詞",
      copied: "已複製",
      next: "傳給你正在用的 Agent，再把它寫的交接貼進 AIHubMix Cloud。",
      note: "免費下載，執行任務需要 Plus。",
      plus: "了解 Plus",
      linkCopied: "連結已複製，貼到瀏覽器開啟。",
      failed: "複製失敗，請手動選取下面的內容：",
    },
    ja: {
      tagline: "クラウドの Coding Agent を、手元のパソコンで",
      download: "アプリをダウンロード",
      copyLink: "ダウンロードリンクをコピー",
      web: "Web 版を開く",
      copyWeb: "Web 版リンクをコピー",
      flow: ["パソコンで始める", "離れるときはクラウドへ", "スマホで進捗を確認"],
      bring: "今の作業も引き継げます",
      from: "Claude Code、Codex",
      guide: "インポート方法を見る",
      other: "ほかの Agent",
      copyPrompt: "引き継ぎプロンプトをコピー",
      copied: "コピーしました",
      next: "今使っている Agent に送り、返ってきたメモを AIHubMix Cloud に貼り付けてください。",
      note: "ダウンロードは無料。タスクの実行には Plus が必要です。",
      plus: "Plus について",
      linkCopied: "リンクをコピーしました。ブラウザに貼り付けて開いてください。",
      failed: "コピーできませんでした。下のテキストを選択してください：",
    },
    de: {
      tagline: "Der Cloud-Coding-Agent, der auf deinem Rechner arbeitet",
      download: "App herunterladen",
      copyLink: "Download-Link kopieren",
      web: "Web-Version öffnen",
      copyWeb: "Web-Link kopieren",
      flow: ["Am Rechner starten", "Vor dem Gehen in die Cloud", "Am Handy nachsehen"],
      bring: "Nimm deine laufende Arbeit mit",
      from: "Claude Code, Codex",
      guide: "So geht der Import",
      other: "Andere Agents",
      copyPrompt: "Übergabe-Prompt kopieren",
      copied: "Kopiert",
      next: "Schick ihn an deinen jetzigen Agent und füge dessen Übergabe in AIHubMix Cloud ein.",
      note: "Kostenloser Download. Zum Ausführen von Aufgaben brauchst du Plus.",
      plus: "Mehr zu Plus",
      linkCopied: "Link kopiert. Füge ihn im Browser ein.",
      failed: "Kopieren fehlgeschlagen. Markiere den Text unten:",
    },
  }

  const PROMPT = {
    en: `I'm continuing this task with another agent. Please write a handoff.

1. Check git status first. Don't commit, push or change any files.
2. Write the handoff as one code block I can copy whole. The next agent sees none of this conversation and must be able to continue from it alone. Include:
   - The project folder, and with git, the branch and any uncommitted changes
   - Goal, and what counts as done
   - What is finished, with the key files
   - What is left, in order, starting with the next step
   - Commands to install, run and test
   - Decisions already made, and approaches that failed
3. Never include keys, passwords or the contents of .env files. Only name the variables that are needed.

Start the handoff with: "Continue this task. Read the handoff, check it against the current code, then start with the next step."`,
    zh: `我要换一个 Agent 继续这个任务，请写一份交接。

1. 先查看 git 状态，不要提交、推送或改动任何文件。
2. 把交接写在一个代码块里，方便我整段复制。下一个 Agent 看不到我们的对话，只凭这份内容就要能接着做。包括：
   - 项目文件夹的路径；用了 git 的话，写上分支和未提交的改动
   - 目标，以及做到什么程度算完成
   - 已完成的部分和关键文件
   - 剩下的工作，按顺序列出，从下一步开始
   - 安装、运行和测试的命令
   - 已经定下的决定，以及试过但行不通的做法
3. 不要写入密钥、密码或 .env 文件的内容，只列出需要哪些变量名。

交接的第一句写：「继续这个任务。先读完交接，和当前代码核对一遍，再从下一步开始。」`,
    "zh-TW": `我要換一個 Agent 繼續這個任務，請寫一份交接。

1. 先查看 git 狀態，不要提交、推送或變更任何檔案。
2. 把交接寫在一個程式碼區塊裡，方便我整段複製。下一個 Agent 看不到我們的對話，只憑這份內容就要能接著做。包括：
   - 專案資料夾的路徑；用了 git 的話，寫上分支和未提交的變更
   - 目標，以及做到什麼程度算完成
   - 已完成的部分和關鍵檔案
   - 剩下的工作，按順序列出，從下一步開始
   - 安裝、執行和測試的指令
   - 已經定下的決定，以及試過但行不通的做法
3. 不要寫入金鑰、密碼或 .env 檔案的內容，只列出需要哪些變數名稱。

交接的第一句寫：「繼續這個任務。先讀完交接，和目前的程式碼核對一遍，再從下一步開始。」`,
    ja: `このタスクを別の Agent で続けます。引き継ぎメモを書いてください。

1. まず git の状態を確認してください。コミット、プッシュ、ファイルの変更はしないでください。
2. まとめてコピーできるよう、メモを 1 つのコードブロックに書いてください。次の Agent はこの会話を見られないので、メモだけで続けられる内容にします。次を含めてください：
   - プロジェクトフォルダーのパス。git を使っている場合はブランチと未コミットの変更
   - 目標と完了の条件
   - 完了した作業と主なファイル
   - 残りの作業（次の一手から順に）
   - インストール、実行、テストのコマンド
   - 決定済みの事項と、試してうまくいかなかった方法
3. キー、パスワード、.env ファイルの中身は書かず、必要な変数名だけを挙げてください。

メモの最初の一文は「このタスクを続けてください。メモを読み、現在のコードと照らし合わせてから、次の一手に着手してください。」としてください。`,
    de: `Ich setze diese Aufgabe mit einem anderen Agent fort. Bitte schreib eine Übergabe.

1. Prüfe zuerst den Git-Status. Committe und pushe nichts und ändere keine Dateien.
2. Schreib die Übergabe in einen einzigen Codeblock, den ich komplett kopieren kann. Der nächste Agent kennt dieses Gespräch nicht und muss allein damit weitermachen können. Dazu gehören:
   - Der Projektordner, bei Git auch Branch und nicht committete Änderungen
   - Ziel, und wann die Aufgabe fertig ist
   - Was erledigt ist, mit den wichtigsten Dateien
   - Was noch fehlt, der Reihe nach, beginnend mit dem nächsten Schritt
   - Befehle zum Installieren, Starten und Testen
   - Getroffene Entscheidungen und Ansätze, die nicht funktioniert haben
3. Schreib keine Schlüssel, Passwörter oder Inhalte von .env-Dateien hinein. Nenne nur die benötigten Variablen.

Beginne die Übergabe mit: „Setze diese Aufgabe fort. Lies die Übergabe, gleiche sie mit dem aktuellen Code ab und beginne mit dem nächsten Schritt.“`,
  }

  const pick = (map, lang) => {
    const l = String(lang || "en")
    if (map[l]) return map[l]
    if (/^zh-(Hant|HK|MO)/i.test(l)) return map["zh-TW"] || map.zh
    return map[l.split("-")[0]] || map.en
  }
  return { langs: Object.keys(T), text: (lang) => pick(T, lang), prompt: (lang) => pick(PROMPT, lang), pick }
})()
