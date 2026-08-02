/**
 * purpose: Store UI translation messages for supported NotebookAI locales.
 * callers: Root layout and translation hooks.
 * deps: @/lib/i18n/config.
 * API: Exports locale message catalog and key types.
 * side effects: None.
 */
import type { Locale } from "@/lib/i18n/config";

export const messages = {
  "en-US": {
    common: {
      brand: "NotebookAI",
      loading: "Loading…",
      signedInFallback: "Signed in",
      languageLabel: "Language"
    },
    landing: {
      eyebrow: "NotebookAI",
      title: "Grounded answers for serious reading.",
      subtitle: "Upload reports, papers, and notes. Ask focused questions. Verify every answer against quoted source evidence.",
      startFree: "Start free",
      logIn: "Log in",
      featureOneTitle: "Source-first",
      featureOneBody: "Keep PDFs, text notes, and web sources in one notebook before you ask anything.",
      featureTwoTitle: "Grounded chat",
      featureTwoBody: "Answers stay tied to retrieved chunks so claims remain inspectable.",
      featureThreeTitle: "Built for return visits",
      featureThreeBody: "Come back to same notebook, sources, and research trail without losing context."
    },
    auth: {
      loginTitle: "Log in",
      loginSubtitle: "Return to notebook-grounded research with your saved sources and answers.",
      loginSubmit: "Log in",
      signupTitle: "Sign up",
      signupSubtitle: "Start a private workspace for source uploads, grounded answers, and citations.",
      signupSubmit: "Create account",
      createAccount: "Create account",
      alreadyHaveAccount: "Already have account?",
      email: "Email",
      password: "Password",
      emailPlaceholder: "name@example.com",
      passwordPlaceholder: "Minimum 6 characters",
      working: "Working...",
      backHome: "Back home",
      requiredError: "Email and password are required",
      confirmNotice: "Check your email to confirm your account, then log in.",
      requestError: "Could not complete auth request"
    },
    notebooksPage: {
      title: "Notebooks",
      subtitle: "Create a notebook to organize sources and grounded answers.",
      loadErrorTitle: "Could not load notebooks",
      loadErrorBody: "Please refresh and try again."
    },
    notebookList: {
      createTitle: "Create notebook",
      createBody: "Start a notebook, then upload sources in next step.",
      titlePlaceholder: "Quarterly planning",
      create: "Create",
      creating: "Creating...",
      createError: "Could not create notebook",
      yourNotebooks: "Your notebooks",
      recentFirst: "Recent notebooks appear first.",
      updated: "Updated {value}",
      empty: "No notebooks yet. Create your first notebook to get started."
    },
    notebookDetail: {
      missingTitle: "Notebook not found",
      missingBody: "This notebook is unavailable or you no longer have access."
    },
    workspace: {
      eyebrow: "Notebook workspace",
      subtitle: "Upload sources, watch indexing state, and ask grounded questions against this notebook.",
      chatTitle: "Grounded chat",
      chatBody: "Answers come from retrieved notebook chunks and include inline source evidence.",
      chatPlaceholder: "Summarize the key findings from the uploaded sources.",
      ask: "Ask",
      asking: "Asking...",
      askQuestionError: "Ask a question about this notebook",
      answerError: "Could not get answer",
      answer: "Answer",
      citations: "Citations",
      chunk: "Chunk {id}",
      noCitations: "No citations returned."
    },
    sources: {
      uploadTitle: "Upload source",
      uploadBody: "PDF and text files are queued for processing after upload.",
      chooseFileError: "Choose a file to upload",
      upload: "Upload",
      uploading: "Uploading...",
      uploadError: "Could not upload source",
      listTitle: "Sources",
      listBody: "Track ingestion status for each notebook source.",
      empty: "No sources yet. Upload a file to start indexing.",
      statusQueued: "Queued",
      statusProcessing: "Processing",
      statusIndexed: "Indexed",
      statusFailed: "Failed"
    },
    appShell: {
      redirectPath: "/login?next=%2Fnotebooks"
    }
  },
  "en-GB": {
    common: {
      brand: "NotebookAI",
      loading: "Loading…",
      signedInFallback: "Signed in",
      languageLabel: "Language"
    },
    landing: {
      eyebrow: "NotebookAI",
      title: "Grounded answers for serious reading.",
      subtitle: "Upload reports, papers, and notes. Ask focused questions. Verify every answer against quoted source evidence.",
      startFree: "Start free",
      logIn: "Log in",
      featureOneTitle: "Source-first",
      featureOneBody: "Keep PDFs, text notes, and web sources in one notebook before you ask anything.",
      featureTwoTitle: "Grounded chat",
      featureTwoBody: "Answers stay tied to retrieved chunks so claims remain inspectable.",
      featureThreeTitle: "Built for return visits",
      featureThreeBody: "Come back to same notebook, sources, and research trail without losing context."
    },
    auth: {
      loginTitle: "Log in",
      loginSubtitle: "Return to notebook-grounded research with your saved sources and answers.",
      loginSubmit: "Log in",
      signupTitle: "Sign up",
      signupSubtitle: "Start a private workspace for source uploads, grounded answers, and citations.",
      signupSubmit: "Create account",
      createAccount: "Create account",
      alreadyHaveAccount: "Already have account?",
      email: "Email",
      password: "Password",
      emailPlaceholder: "name@example.com",
      passwordPlaceholder: "Minimum 6 characters",
      working: "Working...",
      backHome: "Back home",
      requiredError: "Email and password are required",
      confirmNotice: "Check your email to confirm your account, then log in.",
      requestError: "Could not complete auth request"
    },
    notebooksPage: {
      title: "Notebooks",
      subtitle: "Create a notebook to organise sources and grounded answers.",
      loadErrorTitle: "Could not load notebooks",
      loadErrorBody: "Please refresh and try again."
    },
    notebookList: {
      createTitle: "Create notebook",
      createBody: "Start a notebook, then upload sources in next step.",
      titlePlaceholder: "Quarterly planning",
      create: "Create",
      creating: "Creating...",
      createError: "Could not create notebook",
      yourNotebooks: "Your notebooks",
      recentFirst: "Recent notebooks appear first.",
      updated: "Updated {value}",
      empty: "No notebooks yet. Create your first notebook to get started."
    },
    notebookDetail: {
      missingTitle: "Notebook not found",
      missingBody: "This notebook is unavailable or you no longer have access."
    },
    workspace: {
      eyebrow: "Notebook workspace",
      subtitle: "Upload sources, watch indexing state, and ask grounded questions against this notebook.",
      chatTitle: "Grounded chat",
      chatBody: "Answers come from retrieved notebook chunks and include inline source evidence.",
      chatPlaceholder: "Summarise key findings from uploaded sources.",
      ask: "Ask",
      asking: "Asking...",
      askQuestionError: "Ask a question about this notebook",
      answerError: "Could not get answer",
      answer: "Answer",
      citations: "Citations",
      chunk: "Chunk {id}",
      noCitations: "No citations returned."
    },
    sources: {
      uploadTitle: "Upload source",
      uploadBody: "PDF and text files are queued for processing after upload.",
      chooseFileError: "Choose a file to upload",
      upload: "Upload",
      uploading: "Uploading...",
      uploadError: "Could not upload source",
      listTitle: "Sources",
      listBody: "Track ingestion status for each notebook source.",
      empty: "No sources yet. Upload a file to start indexing.",
      statusQueued: "Queued",
      statusProcessing: "Processing",
      statusIndexed: "Indexed",
      statusFailed: "Failed"
    },
    appShell: {
      redirectPath: "/login?next=%2Fnotebooks"
    }
  },
  id: {
    common: {
      brand: "NotebookAI",
      loading: "Memuat…",
      signedInFallback: "Sudah masuk",
      languageLabel: "Bahasa"
    },
    landing: {
      eyebrow: "NotebookAI",
      title: "Jawaban berbasis sumber untuk membaca serius.",
      subtitle: "Unggah laporan, paper, dan catatan. Ajukan pertanyaan terfokus. Verifikasi setiap jawaban dengan kutipan sumber.",
      startFree: "Mulai gratis",
      logIn: "Masuk",
      featureOneTitle: "Sumber lebih dulu",
      featureOneBody: "Simpan PDF, catatan teks, dan sumber web dalam satu notebook sebelum bertanya.",
      featureTwoTitle: "Chat berbasis sumber",
      featureTwoBody: "Jawaban tetap terkait ke potongan yang diambil agar klaim bisa diperiksa.",
      featureThreeTitle: "Dibuat untuk kunjungan ulang",
      featureThreeBody: "Kembali ke notebook, sumber, dan jejak riset yang sama tanpa kehilangan konteks."
    },
    auth: {
      loginTitle: "Masuk",
      loginSubtitle: "Kembali ke riset berbasis notebook dengan sumber dan jawaban yang tersimpan.",
      loginSubmit: "Masuk",
      signupTitle: "Daftar",
      signupSubtitle: "Mulai workspace privat untuk unggahan sumber, jawaban berbasis sumber, dan sitasi.",
      signupSubmit: "Buat akun",
      createAccount: "Buat akun",
      alreadyHaveAccount: "Sudah punya akun?",
      email: "Email",
      password: "Kata sandi",
      emailPlaceholder: "nama@contoh.com",
      passwordPlaceholder: "Minimal 6 karakter",
      working: "Memproses...",
      backHome: "Kembali ke beranda",
      requiredError: "Email dan kata sandi wajib diisi",
      confirmNotice: "Periksa email untuk konfirmasi akun, lalu masuk.",
      requestError: "Permintaan autentikasi gagal"
    },
    notebooksPage: {
      title: "Notebook",
      subtitle: "Buat notebook untuk mengatur sumber dan jawaban berbasis sumber.",
      loadErrorTitle: "Notebook gagal dimuat",
      loadErrorBody: "Segarkan halaman lalu coba lagi."
    },
    notebookList: {
      createTitle: "Buat notebook",
      createBody: "Mulai notebook lalu unggah sumber pada langkah berikutnya.",
      titlePlaceholder: "Perencanaan kuartalan",
      create: "Buat",
      creating: "Membuat...",
      createError: "Notebook gagal dibuat",
      yourNotebooks: "Notebook Anda",
      recentFirst: "Notebook terbaru muncul lebih dulu.",
      updated: "Diperbarui {value}",
      empty: "Belum ada notebook. Buat notebook pertama untuk memulai."
    },
    notebookDetail: {
      missingTitle: "Notebook tidak ditemukan",
      missingBody: "Notebook ini tidak tersedia atau Anda tidak lagi memiliki akses."
    },
    workspace: {
      eyebrow: "Workspace notebook",
      subtitle: "Unggah sumber, lihat status pengindeksan, dan ajukan pertanyaan berbasis sumber untuk notebook ini.",
      chatTitle: "Chat berbasis sumber",
      chatBody: "Jawaban berasal dari potongan notebook yang diambil dan menyertakan bukti sumber di dalam teks.",
      chatPlaceholder: "Rangkum temuan utama dari sumber yang diunggah.",
      ask: "Tanya",
      asking: "Menanyakan...",
      askQuestionError: "Ajukan pertanyaan tentang notebook ini",
      answerError: "Jawaban gagal didapatkan",
      answer: "Jawaban",
      citations: "Sitasi",
      chunk: "Potongan {id}",
      noCitations: "Tidak ada sitasi yang dikembalikan."
    },
    sources: {
      uploadTitle: "Unggah sumber",
      uploadBody: "File PDF dan teks akan masuk antrean pemrosesan setelah diunggah.",
      chooseFileError: "Pilih file untuk diunggah",
      upload: "Unggah",
      uploading: "Mengunggah...",
      uploadError: "Sumber gagal diunggah",
      listTitle: "Sumber",
      listBody: "Lacak status ingest untuk tiap sumber notebook.",
      empty: "Belum ada sumber. Unggah file untuk memulai pengindeksan.",
      statusQueued: "Dalam antrean",
      statusProcessing: "Diproses",
      statusIndexed: "Terindeks",
      statusFailed: "Gagal"
    },
    appShell: {
      redirectPath: "/login?next=%2Fnotebooks"
    }
  },
  ko: {
    common: {
      brand: "NotebookAI",
      loading: "불러오는 중…",
      signedInFallback: "로그인됨",
      languageLabel: "언어"
    },
    landing: {
      eyebrow: "NotebookAI",
      title: "진지한 리서치를 위한 근거 기반 답변.",
      subtitle: "보고서, 논문, 메모를 업로드하세요. 집중된 질문을 하세요. 모든 답변을 인용된 원문 근거로 검증하세요.",
      startFree: "무료로 시작",
      logIn: "로그인",
      featureOneTitle: "소스 우선",
      featureOneBody: "질문하기 전에 PDF, 텍스트 메모, 웹 소스를 한 노트북에 모으세요.",
      featureTwoTitle: "근거 기반 채팅",
      featureTwoBody: "답변은 검색된 청크에 연결되어 주장을 검토할 수 있습니다.",
      featureThreeTitle: "다시 돌아오기 좋음",
      featureThreeBody: "같은 노트북, 소스, 리서치 흐름으로 돌아와도 맥락을 잃지 않습니다."
    },
    auth: {
      loginTitle: "로그인",
      loginSubtitle: "저장된 소스와 답변으로 노트북 기반 리서치로 돌아오세요.",
      loginSubmit: "로그인",
      signupTitle: "회원가입",
      signupSubtitle: "소스 업로드, 근거 기반 답변, 인용을 위한 비공개 워크스페이스를 시작하세요.",
      signupSubmit: "계정 만들기",
      createAccount: "계정 만들기",
      alreadyHaveAccount: "이미 계정이 있나요?",
      email: "이메일",
      password: "비밀번호",
      emailPlaceholder: "name@example.com",
      passwordPlaceholder: "최소 6자",
      working: "처리 중...",
      backHome: "홈으로",
      requiredError: "이메일과 비밀번호가 필요합니다",
      confirmNotice: "이메일에서 계정을 확인한 뒤 로그인하세요.",
      requestError: "인증 요청을 완료할 수 없습니다"
    },
    notebooksPage: {
      title: "노트북",
      subtitle: "소스와 근거 기반 답변을 정리할 노트북을 만드세요.",
      loadErrorTitle: "노트북을 불러올 수 없습니다",
      loadErrorBody: "새로고침 후 다시 시도하세요."
    },
    notebookList: {
      createTitle: "노트북 만들기",
      createBody: "노트북을 만든 뒤 다음 단계에서 소스를 업로드하세요.",
      titlePlaceholder: "분기 계획",
      create: "만들기",
      creating: "만드는 중...",
      createError: "노트북을 만들 수 없습니다",
      yourNotebooks: "내 노트북",
      recentFirst: "최근 노트북이 먼저 표시됩니다.",
      updated: "업데이트됨 {value}",
      empty: "아직 노트북이 없습니다. 첫 노트북을 만들어 시작하세요."
    },
    notebookDetail: {
      missingTitle: "노트북을 찾을 수 없습니다",
      missingBody: "이 노트북을 사용할 수 없거나 더 이상 접근 권한이 없습니다."
    },
    workspace: {
      eyebrow: "노트북 작업 공간",
      subtitle: "소스를 업로드하고, 인덱싱 상태를 확인하고, 이 노트북에 대해 근거 기반 질문을 하세요.",
      chatTitle: "근거 기반 채팅",
      chatBody: "답변은 검색된 노트북 청크에서 생성되며 인라인 소스 근거를 포함합니다.",
      chatPlaceholder: "업로드된 소스의 핵심 내용을 요약해 주세요.",
      ask: "질문",
      asking: "질문 중...",
      askQuestionError: "이 노트북에 대해 질문하세요",
      answerError: "답변을 가져올 수 없습니다",
      answer: "답변",
      citations: "인용",
      chunk: "청크 {id}",
      noCitations: "반환된 인용이 없습니다."
    },
    sources: {
      uploadTitle: "소스 업로드",
      uploadBody: "PDF와 텍스트 파일은 업로드 후 처리 대기열에 들어갑니다.",
      chooseFileError: "업로드할 파일을 선택하세요",
      upload: "업로드",
      uploading: "업로드 중...",
      uploadError: "소스를 업로드할 수 없습니다",
      listTitle: "소스",
      listBody: "각 노트북 소스의 수집 상태를 추적하세요.",
      empty: "아직 소스가 없습니다. 파일을 업로드해 인덱싱을 시작하세요.",
      statusQueued: "대기 중",
      statusProcessing: "처리 중",
      statusIndexed: "인덱싱됨",
      statusFailed: "실패"
    },
    appShell: {
      redirectPath: "/login?next=%2Fnotebooks"
    }
  },
  ja: {
    common: {
      brand: "NotebookAI",
      loading: "読み込み中…",
      signedInFallback: "ログイン中",
      languageLabel: "言語"
    },
    landing: {
      eyebrow: "NotebookAI",
      title: "本格的な読解のための根拠ある回答。",
      subtitle: "レポート、論文、メモをアップロード。焦点を絞った質問を行い、引用された根拠で回答を検証できます。",
      startFree: "無料ではじめる",
      logIn: "ログイン",
      featureOneTitle: "ソース優先",
      featureOneBody: "質問する前に PDF、テキストメモ、Web ソースを 1 つのノートブックにまとめます。",
      featureTwoTitle: "根拠あるチャット",
      featureTwoBody: "回答は取得されたチャンクに結びつき、主張を検証できます。",
      featureThreeTitle: "継続利用向け",
      featureThreeBody: "同じノートブック、ソース、調査履歴に戻っても文脈を失いません。"
    },
    auth: {
      loginTitle: "ログイン",
      loginSubtitle: "保存したソースと回答でノートブック中心の調査に戻れます。",
      loginSubmit: "ログイン",
      signupTitle: "登録",
      signupSubtitle: "ソースのアップロード、根拠ある回答、引用のための非公開ワークスペースを始めましょう。",
      signupSubmit: "アカウントを作成",
      createAccount: "アカウントを作成",
      alreadyHaveAccount: "すでにアカウントがありますか？",
      email: "メール",
      password: "パスワード",
      emailPlaceholder: "name@example.com",
      passwordPlaceholder: "6文字以上",
      working: "処理中...",
      backHome: "ホームへ戻る",
      requiredError: "メールとパスワードは必須です",
      confirmNotice: "メールを確認してアカウントを有効化してからログインしてください。",
      requestError: "認証リクエストを完了できませんでした"
    },
    notebooksPage: {
      title: "ノートブック",
      subtitle: "ソースと根拠ある回答を整理するためのノートブックを作成します。",
      loadErrorTitle: "ノートブックを読み込めませんでした",
      loadErrorBody: "再読み込みしてもう一度お試しください。"
    },
    notebookList: {
      createTitle: "ノートブックを作成",
      createBody: "ノートブックを作成し、次の手順でソースをアップロードします。",
      titlePlaceholder: "四半期計画",
      create: "作成",
      creating: "作成中...",
      createError: "ノートブックを作成できませんでした",
      yourNotebooks: "あなたのノートブック",
      recentFirst: "最近のノートブックが先に表示されます。",
      updated: "更新 {value}",
      empty: "まだノートブックがありません。最初のノートブックを作成して始めましょう。"
    },
    notebookDetail: {
      missingTitle: "ノートブックが見つかりません",
      missingBody: "このノートブックは利用できないか、アクセス権がありません。"
    },
    workspace: {
      eyebrow: "ノートブック作業スペース",
      subtitle: "ソースをアップロードし、インデックス状況を確認し、このノートブックに対して根拠ある質問を行えます。",
      chatTitle: "根拠あるチャット",
      chatBody: "回答は取得されたノートブックのチャンクから生成され、インラインの根拠を含みます。",
      chatPlaceholder: "アップロードされたソースの主要な知見を要約してください。",
      ask: "質問する",
      asking: "質問中...",
      askQuestionError: "このノートブックについて質問してください",
      answerError: "回答を取得できませんでした",
      answer: "回答",
      citations: "引用",
      chunk: "チャンク {id}",
      noCitations: "引用は返されませんでした。"
    },
    sources: {
      uploadTitle: "ソースをアップロード",
      uploadBody: "PDF とテキストファイルはアップロード後に処理キューへ入ります。",
      chooseFileError: "アップロードするファイルを選択してください",
      upload: "アップロード",
      uploading: "アップロード中...",
      uploadError: "ソースをアップロードできませんでした",
      listTitle: "ソース",
      listBody: "各ノートブックソースの取り込み状況を追跡します。",
      empty: "まだソースがありません。ファイルをアップロードしてインデックスを開始してください。",
      statusQueued: "待機中",
      statusProcessing: "処理中",
      statusIndexed: "インデックス済み",
      statusFailed: "失敗"
    },
    appShell: {
      redirectPath: "/login?next=%2Fnotebooks"
    }
  }
} as const satisfies Record<Locale, Record<string, Record<string, string>>>;

export type MessageCatalog = (typeof messages)[Locale];

export type MessageNamespace = keyof MessageCatalog;
