'use strict';

/*
 * Web dashboard internationalization configuration.
 *
 * Supported languages: Korean (ko), English (en), Spanish (es), Japanese (ja).
 * Any other browser/requested language falls back to English.
 *
 * Optional overrides can be provided before this script loads:
 *   window.MEDIA_SERVER_I18N_CONFIG = {
 *     defaultLanguage: 'en',
 *     fallbackLanguage: 'en',
 *     supportedLanguages: ['ko', 'en', 'es', 'ja'],
 *     storageKey: 'media_server_lang',
 *   };
 */
(function initMediaServerI18n(global) {
  const config = Object.assign({
    defaultLanguage: 'en',
    fallbackLanguage: 'en',
    supportedLanguages: ['ko', 'en', 'es', 'ja'],
    storageKey: 'media_server_lang',
  }, global.MEDIA_SERVER_I18N_CONFIG || {});

  const LOCALES = {
    ko: 'ko-KR',
    en: 'en-US',
    es: 'es-ES',
    ja: 'ja-JP',
  };

  const LANGUAGE_LABELS = {
    ko: '한국어',
    en: 'English',
    es: 'Español',
    ja: '日本語',
  };

  const messages = {
    ko: {
      'app.title': 'Media Server',
      'auth.passwordPrompt': '비밀번호를 입력하세요',
      'auth.passwordPlaceholder': '비밀번호',
      'auth.login': '로그인',
      'auth.logout': '로그아웃',
      'auth.loginFailed': '로그인에 실패했습니다',
      'auth.connectFailed': '서버에 연결할 수 없습니다',
      'auth.required': '인증이 필요합니다',

      'nav.media': '미디어',
      'nav.comics': '만화',
      'nav.jobs': '인코딩 작업',
      'nav.settings': '설정',
      'nav.searchPlaceholder': '이름 검색…',
      'nav.upload': '＋ 업로드',

      'upload.title': '업로드',
      'upload.subtitle': '용량 제한 없음 · 브라우저에서 파일을 직접 스트리밍합니다',
      'upload.closeTitle': '닫기',
      'upload.drop': '파일을 놓으면 업로드됩니다',
      'upload.cancelTitle': '취소/숨기기',
      'upload.waiting': '대기 중',
      'upload.done': '완료',
      'upload.doneComic': '완료 · 만화',
      'upload.doneTranscode': '완료 · 인코딩 대기',
      'upload.cancelled': '취소됨',
      'upload.failed': '실패',
      'upload.failedStatus': '업로드 실패 ({status})',
      'upload.networkError': '네트워크 오류',

      'media.count': '{count}개',
      'media.allTags': '태그 전체',
      'media.emptyFiltered': '조건에 맞는 미디어가 없습니다.',
      'media.emptyAll': '업로드한 미디어가 없습니다. 파일을 끌어다 놓거나 업로드 버튼을 누르세요.',
      'media.empty': '업로드한 미디어가 없습니다.',
      'media.loadMore': '더 불러오기',
      'media.deleteConfirm': '"{name}"을(를) 삭제할까요?\n원본 파일과 인코딩 결과가 모두 삭제됩니다.',
      'media.deleted': '삭제했습니다',
      'media.action.open': '열기',
      'media.action.read': '읽기',
      'media.action.info': '정보',

      'kind.all': '전체',
      'kind.video': '영상',
      'kind.comic': '만화',
      'kind.image': '이미지',
      'kind.file': '파일',
      'kind.other': '기타',

      'status.pending': '대기 중',
      'status.processing': '인코딩 중',
      'status.done': '완료',
      'status.failed': '실패',
      'status.cancelled': '취소됨',

      'comics.title': '만화 아카이브',
      'comics.subtitle': 'ZIP/CBZ를 압축 해제하지 않고 그대로 읽습니다',
      'comics.empty': '만화 ZIP/CBZ 파일이 없습니다.',

      'reader.close': '✕ 닫기',
      'reader.prev': '‹ 이전',
      'reader.next': '다음 ›',
      'reader.jumpTitle': '페이지로 이동',
      'reader.fitScreen': '화면 맞춤',
      'reader.fitWidth': '폭 맞춤',
      'reader.pageAlt': '페이지',
      'reader.pageError': '페이지를 불러올 수 없습니다.',

      'detail.rename': '이름 변경',
      'detail.renamePrompt': '새 이름을 입력하세요',
      'detail.renamed': '이름을 변경했습니다',
      'detail.tags': '태그',
      'detail.tagPlaceholder': '태그 입력 후 Enter',
      'detail.add': '추가',
      'detail.encoding': '인코딩',
      'detail.startEncoding': '인코딩 시작',
      'detail.downloadOriginal': '⬇ 원본 다운로드',
      'detail.noPreview': '미리보기를 지원하지 않는 형식입니다. 다운로드해서 확인하세요.',
      'detail.playbackWarning': '이 형식은 브라우저에서 바로 재생되지 않을 수 있습니다. 인코딩된 버전을 선택하세요.',
      'detail.noTranscodes': '아직 인코딩 작업이 없습니다.',
      'detail.noTags': '태그 없음',
      'detail.noPresets': '프리셋이 없습니다',
      'detail.removeTagTitle': '제거',

      'info.kind': '종류',
      'info.size': '크기',
      'info.filename': '파일명',
      'info.resolution': '해상도',
      'info.duration': '길이',
      'info.pages': '페이지',
      'info.pageCount': '{count}쪽',
      'info.uploaded': '업로드',

      'jobs.title': '인코딩 작업',
      'jobs.empty': '인코딩 작업이 없습니다.',
      'jobs.cancel': '취소',
      'jobs.retry': '재시도',
      'jobs.delete': '삭제',
      'jobs.open': '열기',
      'jobs.download': '⬇ 다운로드',
      'jobs.audio': '오디오 {kbps}kbps',
      'jobs.cancelToast': '작업을 취소했습니다',
      'jobs.retryToast': '작업을 다시 대기열에 넣었습니다',
      'jobs.deleteConfirm': '이 인코딩 결과를 삭제할까요?',
      'jobs.deleteToast': '삭제했습니다',
      'jobs.presetRequired': '인코딩 프리셋을 먼저 추가하세요',
      'jobs.startedToast': '인코딩 작업을 시작했습니다',

      'settings.encodingDefaults': '인코딩 기본 설정',
      'settings.autoTranscode': '업로드한 영상 자동 인코딩',
      'settings.defaultPreset': '기본 프리셋',
      'settings.concurrency': '동시 인코딩 수 (1~8)',
      'settings.save': '설정 저장',
      'settings.saveNote': '영상을 업로드하면 기본 프리셋으로 자동 인코딩됩니다. 동시 인코딩 수는 CPU/GPU 성능에 맞게 조절하세요.',
      'settings.presets': '화질 프리셋',
      'settings.noPresets': '프리셋이 없습니다.',
      'settings.name': '이름',
      'settings.namePlaceholder': '예: 모바일 540p',
      'settings.height': '세로 해상도 (0=원본 유지)',
      'settings.crf': 'CRF (낮을수록 고화질)',
      'settings.audio': '오디오 비트레이트 (kbps)',
      'settings.saveEdit': '프리셋 수정 저장',
      'settings.addPreset': '프리셋 추가',
      'settings.tags': '태그 관리',
      'settings.noTags': '태그가 없습니다.',
      'settings.newTagPlaceholder': '새 태그 이름',
      'settings.serverInfo': '서버 정보',
      'settings.infoUpload': '<b>업로드 용량 제한 없음</b> — 브라우저가 파일을 서버로 스트리밍하며 메모리에 통째로 올리지 않습니다.',
      'settings.infoComic': '<b>만화 즉시 조회</b> — ZIP/CBZ를 압축 해제하지 않고 페이지 단위로 스트리밍합니다.',
      'settings.infoTranscode': '<b>비동기 인코딩</b> — ffmpeg 작업 큐가 백그라운드에서 처리하고, 서버 재시작 후에도 대기 작업을 이어갑니다.',
      'settings.infoStream': '<b>영상 스트리밍</b> — HTTP Range 요청을 지원해 원하는 위치로 탐색할 수 있습니다.',
      'settings.saved': '설정을 저장했습니다',
      'settings.presetNameRequired': '프리셋 이름을 입력하세요',
      'settings.presetUpdated': '프리셋을 수정했습니다',
      'settings.presetAdded': '프리셋을 추가했습니다',
      'settings.presetDeleteConfirm': '이 프리셋을 삭제할까요? 이미 생성된 인코딩 결과에는 영향이 없습니다.',
      'settings.presetDeleted': '프리셋을 삭제했습니다',
      'settings.tagAdded': '태그를 추가했습니다',
      'settings.tagDeleteConfirm': '이 태그를 삭제할까요? 모든 미디어에서 태그가 제거됩니다.',
      'settings.tagDeleted': '태그를 삭제했습니다',
      'settings.language': '언어',
      'settings.loading': '불러오는 중…',

      "upload.clearFinished": "완료된 항목 모두 지우기",
      "folders.root": "루트",
      "folders.new": "새 폴더",
      "folders.newPrompt": "폴더 이름을 입력하세요",
      "folders.rename": "이름 변경",
      "folders.renamePrompt": "새 폴더 이름을 입력하세요",
      "folders.deleteConfirm": "\"{name}\" 폴더와 안의 모든 항목을 삭제할까요?",
      "folders.created": "폴더를 만들었습니다",
      "folders.renamed": "폴더 이름을 변경했습니다",
      "folders.moved": "이동했습니다",
      "folders.deleted": "폴더를 삭제했습니다",
      "folders.moveTo": "이동…",
      "folders.moveTitle": "폴더로 이동",
      "folders.uploadHere": "여기에 업로드",
      "folders.count": "폴더 {folders}개 · 항목 {media}개",
      "context.more": "더 보기",
      "error.folderNotFound": "폴더를 찾을 수 없습니다",
      "error.folderExists": "같은 위치에 이미 존재하는 폴더입니다",
      "error.folderMoveInvalid": "폴더를 자기 자신이나 하위 폴더로 이동할 수 없습니다",
      "error.folderNameRequired": "폴더 이름을 입력하세요",
      "error.folderNameTooLong": "폴더 이름은 100자 이하여야 합니다",
      'preset.high1080p': '고화질 1080p',
      'preset.standard720p': '표준 720p',
      'preset.low480p': '저용량 480p',

      'common.close': '닫기',
      'common.cancel': '취소',
      'common.delete': '삭제',
      'common.add': '추가',
      'common.edit': '수정',
      'common.open': '열기',
      'common.download': '다운로드',
      'common.retry': '재시도',
      'common.remove': '제거',
      'common.refresh': '새로고침',
      'common.original': '원본',
      'common.originalResolution': '원본 해상도',
      'common.loading': '불러오는 중…',
      'common.none': '선택 없음',

      'error.requestFailed': '요청 실패 ({status})',
      'error.fileNotFound': '파일을 찾을 수 없습니다',
      'error.uploadFailed': '업로드에 실패했습니다',
      'error.badBody': '잘못된 요청 본문입니다',
      'error.uploadInterrupted': '업로드가 중단되었습니다',
      'error.emptyFile': '빈 파일은 업로드할 수 없습니다',
      'error.uploadResult': '업로드 결과를 읽을 수 없습니다',
      'error.mediaNotFound': '미디어를 찾을 수 없습니다',
      'error.badRequest': '요청 형식이 올바르지 않습니다',
      'error.nameRequired': '이름을 입력하세요',
      'error.nameTooLong': '이름은 200자 이하여야 합니다',
      'error.notComic': '만화 아카이브가 아닙니다',
      'error.pageNotFound': '페이지를 찾을 수 없습니다',
      'error.videoOnly': '영상 파일만 인코딩할 수 있습니다',
      'error.presetRequired': '인코딩 프리셋을 선택하세요',
      'error.encodingPresetNotFound': '인코딩 프리셋을 찾을 수 없습니다',
      'error.jobNotFound': '작업을 찾을 수 없습니다',
      'error.cancelNotAllowed': '대기 또는 진행 중인 작업만 취소할 수 있습니다',
      'error.retryNotAllowed': '실패 또는 취소된 작업만 재시도할 수 있습니다',
      'error.cancelFirst': '진행 중인 작업은 먼저 취소하세요',
      'error.tagNameRequired': '태그 이름을 입력하세요',
      'error.tagTooLong': '태그는 50자 이하여야 합니다',
      'error.tagExists': '이미 존재하는 태그입니다',
      'error.tagNotFound': '태그를 찾을 수 없습니다',
      'error.tagMissing': '존재하지 않는 태그가 포함되어 있습니다',
      'error.tagMissingSingle': '존재하지 않는 태그입니다',
      'error.presetNameRequired': '프리셋 이름을 입력하세요',
      'error.presetNameTooLong': '프리셋 이름은 50자 이하여야 합니다',
      'error.heightRange': '세로 해상도는 144~4320 또는 0(원본 유지)이어야 합니다',
      'error.heightEven': '세로 해상도는 짝수여야 합니다',
      'error.crfRange': 'CRF는 0~51 사이여야 합니다',
      'error.audioRange': '오디오 비트레이트는 32~512 kbps 사이여야 합니다',
      'error.presetExists': '이미 존재하는 프리셋 이름입니다',
      'error.presetNotFound': '프리셋을 찾을 수 없습니다',
      'error.concurrencyRange': '동시 인코딩 수는 1~8 사이여야 합니다',
      'error.defaultPresetMissing': '존재하지 않는 프리셋입니다',
      'error.wrongPassword': '비밀번호가 올바르지 않습니다',
      'error.authRequired': '인증이 필요합니다',
      'error.badContentLength': '잘못된 Content-Length 헤더입니다',
      'error.bodyTooLarge': '요청 본문이 너무 큽니다',
      'error.bodyAborted': '요청 본문이 중단되었습니다',
      'error.badRequestSimple': '잘못된 요청입니다',
      'error.internal': '서버 내부 오류가 발생했습니다',
      'error.archiveRead': '아카이브를 읽을 수 없습니다',
      'error.invalidZip': '올바른 ZIP 파일이 아닙니다',
      'error.noImages': '아카이브에 이미지 페이지가 없습니다',
      'error.pageRead': '페이지를 읽을 수 없습니다',
      'error.ffmpegCrash': 'ffmpeg가 비정상 종료되었습니다',
      'error.sourceMissing': '원본 파일을 찾을 수 없습니다',
      'error.ffmpegSpawn': 'ffmpeg 실행에 실패했습니다',
      'error.transcodeInternal': '인코딩 중 내부 오류가 발생했습니다',
      'error.jobThread': '작업 스레드를 시작하지 못했습니다',
    },

    en: {
      'app.title': 'Media Server',
      'auth.passwordPrompt': 'Enter your password',
      'auth.passwordPlaceholder': 'Password',
      'auth.login': 'Log in',
      'auth.logout': 'Log out',
      'auth.loginFailed': 'Login failed',
      'auth.connectFailed': 'Unable to connect to the server',
      'auth.required': 'Authentication required',

      'nav.media': 'Media',
      'nav.comics': 'Comics',
      'nav.jobs': 'Encoding jobs',
      'nav.settings': 'Settings',
      'nav.searchPlaceholder': 'Search by name…',
      'nav.upload': '+ Upload',

      'upload.title': 'Upload',
      'upload.subtitle': 'No size limit · Files stream directly from your browser',
      'upload.closeTitle': 'Close',
      'upload.drop': 'Drop files to upload',
      'upload.cancelTitle': 'Cancel / hide',
      'upload.waiting': 'Waiting',
      'upload.done': 'Done',
      'upload.doneComic': 'Done · Comic',
      'upload.doneTranscode': 'Done · Encoding queued',
      'upload.cancelled': 'Cancelled',
      'upload.failed': 'Failed',
      'upload.failedStatus': 'Upload failed ({status})',
      'upload.networkError': 'Network error',

      'media.count': '{count} items',
      'media.allTags': 'All tags',
      'media.emptyFiltered': 'No media matches the current filters.',
      'media.emptyAll': 'No media yet. Drag files here or click the upload button.',
      'media.empty': 'No media uploaded yet.',
      'media.loadMore': 'Load more',
      'media.deleteConfirm': 'Delete "{name}"?\nThe original file and all encoded outputs will be removed.',
      'media.deleted': 'Deleted',
      'media.action.open': 'Open',
      'media.action.read': 'Read',
      'media.action.info': 'Info',

      'kind.all': 'All',
      'kind.video': 'Video',
      'kind.comic': 'Comic',
      'kind.image': 'Image',
      'kind.file': 'File',
      'kind.other': 'Other',

      'status.pending': 'Pending',
      'status.processing': 'Encoding',
      'status.done': 'Done',
      'status.failed': 'Failed',
      'status.cancelled': 'Cancelled',

      'comics.title': 'Comic archive',
      'comics.subtitle': 'Read ZIP/CBZ files directly without extracting them',
      'comics.empty': 'No comic ZIP/CBZ files.',

      'reader.close': '✕ Close',
      'reader.prev': '‹ Prev',
      'reader.next': 'Next ›',
      'reader.jumpTitle': 'Go to page',
      'reader.fitScreen': 'Fit screen',
      'reader.fitWidth': 'Fit width',
      'reader.pageAlt': 'Page',
      'reader.pageError': 'Unable to load page.',

      'detail.rename': 'Rename',
      'detail.renamePrompt': 'Enter a new name',
      'detail.renamed': 'Name updated',
      'detail.tags': 'Tags',
      'detail.tagPlaceholder': 'Type a tag and press Enter',
      'detail.add': 'Add',
      'detail.encoding': 'Encoding',
      'detail.startEncoding': 'Start encoding',
      'detail.downloadOriginal': '⬇ Download original',
      'detail.noPreview': 'Preview is not supported for this format. Download it to view.',
      'detail.playbackWarning': 'This format may not play directly in your browser. Choose an encoded version.',
      'detail.noTranscodes': 'No encoding jobs yet.',
      'detail.noTags': 'No tags',
      'detail.noPresets': 'No presets available',
      'detail.removeTagTitle': 'Remove',

      'info.kind': 'Type',
      'info.size': 'Size',
      'info.filename': 'Filename',
      'info.resolution': 'Resolution',
      'info.duration': 'Duration',
      'info.pages': 'Pages',
      'info.pageCount': '{count} pages',
      'info.uploaded': 'Uploaded',

      'jobs.title': 'Encoding jobs',
      'jobs.empty': 'No encoding jobs.',
      'jobs.cancel': 'Cancel',
      'jobs.retry': 'Retry',
      'jobs.delete': 'Delete',
      'jobs.open': 'Open',
      'jobs.download': '⬇ Download',
      'jobs.audio': 'Audio {kbps} kbps',
      'jobs.cancelToast': 'Job cancelled',
      'jobs.retryToast': 'Job queued again',
      'jobs.deleteConfirm': 'Delete this encoded result?',
      'jobs.deleteToast': 'Deleted',
      'jobs.presetRequired': 'Add an encoding preset first',
      'jobs.startedToast': 'Encoding job started',

      'settings.encodingDefaults': 'Default encoding settings',
      'settings.autoTranscode': 'Automatically encode uploaded videos',
      'settings.defaultPreset': 'Default preset',
      'settings.concurrency': 'Concurrent encodes (1–8)',
      'settings.save': 'Save settings',
      'settings.saveNote': 'Uploaded videos are encoded automatically with the default preset. Adjust concurrency to match your CPU/GPU capacity.',
      'settings.presets': 'Quality presets',
      'settings.noPresets': 'No presets.',
      'settings.name': 'Name',
      'settings.namePlaceholder': 'e.g. Mobile 540p',
      'settings.height': 'Vertical resolution (0 = keep original)',
      'settings.crf': 'CRF (lower is higher quality)',
      'settings.audio': 'Audio bitrate (kbps)',
      'settings.saveEdit': 'Save preset changes',
      'settings.addPreset': 'Add preset',
      'settings.tags': 'Tag management',
      'settings.noTags': 'No tags.',
      'settings.newTagPlaceholder': 'New tag name',
      'settings.serverInfo': 'Server info',
      'settings.infoUpload': '<b>No upload size limit</b> — The browser streams files to the server without loading them fully into memory.',
      'settings.infoComic': '<b>Instant comic viewing</b> — Streams ZIP/CBZ pages without extracting the archive.',
      'settings.infoTranscode': '<b>Asynchronous encoding</b> — An ffmpeg job queue runs in the background and resumes pending jobs after a restart.',
      'settings.infoStream': '<b>Video streaming</b> — Supports HTTP Range requests for seeking to any position.',
      'settings.saved': 'Settings saved',
      'settings.presetNameRequired': 'Enter a preset name',
      'settings.presetUpdated': 'Preset updated',
      'settings.presetAdded': 'Preset added',
      'settings.presetDeleteConfirm': 'Delete this preset? Existing encoded results are not affected.',
      'settings.presetDeleted': 'Preset deleted',
      'settings.tagAdded': 'Tag added',
      'settings.tagDeleteConfirm': 'Delete this tag? It will be removed from all media.',
      'settings.tagDeleted': 'Tag deleted',
      'settings.language': 'Language',
      'settings.loading': 'Loading…',

      "upload.clearFinished": "Erase all finished",
      "folders.root": "Root",
      "folders.new": "New folder",
      "folders.newPrompt": "Enter a folder name",
      "folders.rename": "Rename",
      "folders.renamePrompt": "Enter a new folder name",
      "folders.deleteConfirm": "Delete folder \"{name}\" and all of its contents?",
      "folders.created": "Folder created",
      "folders.renamed": "Folder renamed",
      "folders.moved": "Moved",
      "folders.deleted": "Folder deleted",
      "folders.moveTo": "Move to…",
      "folders.moveTitle": "Move to folder",
      "folders.uploadHere": "Upload here",
      "folders.count": "{folders} folders · {media} items",
      "context.more": "More actions",
      "error.folderNotFound": "Folder not found",
      "error.folderExists": "A folder with that name already exists here",
      "error.folderMoveInvalid": "Cannot move a folder into itself or one of its subfolders",
      "error.folderNameRequired": "Enter a folder name",
      "error.folderNameTooLong": "Folder names must be 100 characters or fewer",
      'preset.high1080p': 'High quality 1080p',
      'preset.standard720p': 'Standard 720p',
      'preset.low480p': 'Low size 480p',

      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.delete': 'Delete',
      'common.add': 'Add',
      'common.edit': 'Edit',
      'common.open': 'Open',
      'common.download': 'Download',
      'common.retry': 'Retry',
      'common.remove': 'Remove',
      'common.refresh': 'Refresh',
      'common.original': 'Original',
      'common.originalResolution': 'Original resolution',
      'common.loading': 'Loading…',
      'common.none': 'None',

      'error.requestFailed': 'Request failed ({status})',
      'error.fileNotFound': 'File not found',
      'error.uploadFailed': 'Upload failed',
      'error.badBody': 'Invalid request body',
      'error.uploadInterrupted': 'Upload interrupted',
      'error.emptyFile': 'Empty files cannot be uploaded',
      'error.uploadResult': 'Unable to read upload result',
      'error.mediaNotFound': 'Media not found',
      'error.badRequest': 'Invalid request format',
      'error.nameRequired': 'Enter a name',
      'error.nameTooLong': 'Name must be 200 characters or fewer',
      'error.notComic': 'Not a comic archive',
      'error.pageNotFound': 'Page not found',
      'error.videoOnly': 'Only video files can be encoded',
      'error.presetRequired': 'Select an encoding preset',
      'error.encodingPresetNotFound': 'Encoding preset not found',
      'error.jobNotFound': 'Job not found',
      'error.cancelNotAllowed': 'Only pending or running jobs can be cancelled',
      'error.retryNotAllowed': 'Only failed or cancelled jobs can be retried',
      'error.cancelFirst': 'Cancel the running job first',
      'error.tagNameRequired': 'Enter a tag name',
      'error.tagTooLong': 'Tags must be 50 characters or fewer',
      'error.tagExists': 'Tag already exists',
      'error.tagNotFound': 'Tag not found',
      'error.tagMissing': 'One or more tags do not exist',
      'error.tagMissingSingle': 'Tag does not exist',
      'error.presetNameRequired': 'Enter a preset name',
      'error.presetNameTooLong': 'Preset names must be 50 characters or fewer',
      'error.heightRange': 'Vertical resolution must be 144–4320, or 0 to keep the original',
      'error.heightEven': 'Vertical resolution must be even',
      'error.crfRange': 'CRF must be between 0 and 51',
      'error.audioRange': 'Audio bitrate must be between 32 and 512 kbps',
      'error.presetExists': 'Preset name already exists',
      'error.presetNotFound': 'Preset not found',
      'error.concurrencyRange': 'Concurrent encodes must be between 1 and 8',
      'error.defaultPresetMissing': 'Preset does not exist',
      'error.wrongPassword': 'Incorrect password',
      'error.authRequired': 'Authentication required',
      'error.badContentLength': 'Invalid Content-Length header',
      'error.bodyTooLarge': 'Request body is too large',
      'error.bodyAborted': 'Request body was interrupted',
      'error.badRequestSimple': 'Bad request',
      'error.internal': 'Internal server error',
      'error.archiveRead': 'Unable to read the archive',
      'error.invalidZip': 'Not a valid ZIP file',
      'error.noImages': 'The archive contains no image pages',
      'error.pageRead': 'Unable to read the page',
      'error.ffmpegCrash': 'ffmpeg exited unexpectedly',
      'error.sourceMissing': 'Source file not found',
      'error.ffmpegSpawn': 'Failed to run ffmpeg',
      'error.transcodeInternal': 'Internal error during encoding',
      'error.jobThread': 'Failed to start the job thread',
    },

    es: {
      'app.title': 'Media Server',
      'auth.passwordPrompt': 'Introduce tu contraseña',
      'auth.passwordPlaceholder': 'Contraseña',
      'auth.login': 'Iniciar sesión',
      'auth.logout': 'Cerrar sesión',
      'auth.loginFailed': 'Error al iniciar sesión',
      'auth.connectFailed': 'No se puede conectar al servidor',
      'auth.required': 'Se requiere autenticación',

      'nav.media': 'Medios',
      'nav.comics': 'Cómics',
      'nav.jobs': 'Trabajos de codificación',
      'nav.settings': 'Ajustes',
      'nav.searchPlaceholder': 'Buscar por nombre…',
      'nav.upload': '+ Subir',

      'upload.title': 'Subir',
      'upload.subtitle': 'Sin límite de tamaño · Los archivos se transmiten directamente desde el navegador',
      'upload.closeTitle': 'Cerrar',
      'upload.drop': 'Suelta los archivos para subirlos',
      'upload.cancelTitle': 'Cancelar / ocultar',
      'upload.waiting': 'En espera',
      'upload.done': 'Completado',
      'upload.doneComic': 'Completado · Cómic',
      'upload.doneTranscode': 'Completado · Codificación en cola',
      'upload.cancelled': 'Cancelado',
      'upload.failed': 'Fallido',
      'upload.failedStatus': 'Error de subida ({status})',
      'upload.networkError': 'Error de red',

      'media.count': '{count} elementos',
      'media.allTags': 'Todas las etiquetas',
      'media.emptyFiltered': 'Ningún medio coincide con los filtros actuales.',
      'media.emptyAll': 'Aún no hay medios. Arrastra archivos aquí o pulsa el botón de subida.',
      'media.empty': 'Aún no se han subido medios.',
      'media.loadMore': 'Cargar más',
      'media.deleteConfirm': '¿Eliminar "{name}"?\nSe eliminarán el archivo original y todas las versiones codificadas.',
      'media.deleted': 'Eliminado',
      'media.action.open': 'Abrir',
      'media.action.read': 'Leer',
      'media.action.info': 'Info',

      'kind.all': 'Todo',
      'kind.video': 'Vídeo',
      'kind.comic': 'Cómic',
      'kind.image': 'Imagen',
      'kind.file': 'Archivo',
      'kind.other': 'Otros',

      'status.pending': 'Pendiente',
      'status.processing': 'Codificando',
      'status.done': 'Completado',
      'status.failed': 'Fallido',
      'status.cancelled': 'Cancelado',

      'comics.title': 'Archivo de cómics',
      'comics.subtitle': 'Lee archivos ZIP/CBZ sin extraerlos',
      'comics.empty': 'No hay archivos ZIP/CBZ de cómics.',

      'reader.close': '✕ Cerrar',
      'reader.prev': '‹ Anterior',
      'reader.next': 'Siguiente ›',
      'reader.jumpTitle': 'Ir a la página',
      'reader.fitScreen': 'Ajustar a pantalla',
      'reader.fitWidth': 'Ajustar al ancho',
      'reader.pageAlt': 'Página',
      'reader.pageError': 'No se puede cargar la página.',

      'detail.rename': 'Renombrar',
      'detail.renamePrompt': 'Introduce un nuevo nombre',
      'detail.renamed': 'Nombre actualizado',
      'detail.tags': 'Etiquetas',
      'detail.tagPlaceholder': 'Escribe una etiqueta y pulsa Enter',
      'detail.add': 'Añadir',
      'detail.encoding': 'Codificación',
      'detail.startEncoding': 'Iniciar codificación',
      'detail.downloadOriginal': '⬇ Descargar original',
      'detail.noPreview': 'No se admite la vista previa de este formato. Descárgalo para verlo.',
      'detail.playbackWarning': 'Es posible que este formato no se reproduzca directamente en el navegador. Elige una versión codificada.',
      'detail.noTranscodes': 'Aún no hay trabajos de codificación.',
      'detail.noTags': 'Sin etiquetas',
      'detail.noPresets': 'No hay ajustes predefinidos',
      'detail.removeTagTitle': 'Quitar',

      'info.kind': 'Tipo',
      'info.size': 'Tamaño',
      'info.filename': 'Nombre de archivo',
      'info.resolution': 'Resolución',
      'info.duration': 'Duración',
      'info.pages': 'Páginas',
      'info.pageCount': '{count} páginas',
      'info.uploaded': 'Subido',

      'jobs.title': 'Trabajos de codificación',
      'jobs.empty': 'No hay trabajos de codificación.',
      'jobs.cancel': 'Cancelar',
      'jobs.retry': 'Reintentar',
      'jobs.delete': 'Eliminar',
      'jobs.open': 'Abrir',
      'jobs.download': '⬇ Descargar',
      'jobs.audio': 'Audio {kbps} kbps',
      'jobs.cancelToast': 'Trabajo cancelado',
      'jobs.retryToast': 'Trabajo reenviado a la cola',
      'jobs.deleteConfirm': '¿Eliminar este resultado codificado?',
      'jobs.deleteToast': 'Eliminado',
      'jobs.presetRequired': 'Añade primero un ajuste predefinido de codificación',
      'jobs.startedToast': 'Trabajo de codificación iniciado',

      'settings.encodingDefaults': 'Ajustes de codificación predeterminados',
      'settings.autoTranscode': 'Codificar automáticamente los vídeos subidos',
      'settings.defaultPreset': 'Ajuste predeterminado',
      'settings.concurrency': 'Codificaciones simultáneas (1–8)',
      'settings.save': 'Guardar ajustes',
      'settings.saveNote': 'Los vídeos subidos se codifican automáticamente con el ajuste predeterminado. Ajusta la concurrencia según la capacidad de tu CPU/GPU.',
      'settings.presets': 'Ajustes de calidad',
      'settings.noPresets': 'No hay ajustes predefinidos.',
      'settings.name': 'Nombre',
      'settings.namePlaceholder': 'p. ej. Móvil 540p',
      'settings.height': 'Resolución vertical (0 = mantener original)',
      'settings.crf': 'CRF (más bajo = mayor calidad)',
      'settings.audio': 'Tasa de bits de audio (kbps)',
      'settings.saveEdit': 'Guardar cambios del ajuste',
      'settings.addPreset': 'Añadir ajuste',
      'settings.tags': 'Gestión de etiquetas',
      'settings.noTags': 'No hay etiquetas.',
      'settings.newTagPlaceholder': 'Nombre de nueva etiqueta',
      'settings.serverInfo': 'Información del servidor',
      'settings.infoUpload': '<b>Sin límite de tamaño de subida</b> — El navegador transmite los archivos al servidor sin cargarlos por completo en memoria.',
      'settings.infoComic': '<b>Lectura instantánea de cómics</b> — Transmite páginas ZIP/CBZ sin extraer el archivo.',
      'settings.infoTranscode': '<b>Codificación asíncrona</b> — Una cola de trabajos de ffmpeg se ejecuta en segundo plano y reanuda los trabajos pendientes tras reiniciar.',
      'settings.infoStream': '<b>Streaming de vídeo</b> — Admite solicitudes HTTP Range para saltar a cualquier posición.',
      'settings.saved': 'Ajustes guardados',
      'settings.presetNameRequired': 'Introduce un nombre para el ajuste',
      'settings.presetUpdated': 'Ajuste actualizado',
      'settings.presetAdded': 'Ajuste añadido',
      'settings.presetDeleteConfirm': '¿Eliminar este ajuste? Los resultados ya codificados no se verán afectados.',
      'settings.presetDeleted': 'Ajuste eliminado',
      'settings.tagAdded': 'Etiqueta añadida',
      'settings.tagDeleteConfirm': '¿Eliminar esta etiqueta? Se quitará de todos los medios.',
      'settings.tagDeleted': 'Etiqueta eliminada',
      'settings.language': 'Idioma',
      'settings.loading': 'Cargando…',

      "upload.clearFinished": "Borrar todos los completados",
      "folders.root": "Raíz",
      "folders.new": "Nueva carpeta",
      "folders.newPrompt": "Introduce un nombre de carpeta",
      "folders.rename": "Renombrar",
      "folders.renamePrompt": "Introduce un nuevo nombre de carpeta",
      "folders.deleteConfirm": "¿Eliminar la carpeta \"{name}\" y todo su contenido?",
      "folders.created": "Carpeta creada",
      "folders.renamed": "Carpeta renombrada",
      "folders.moved": "Movido",
      "folders.deleted": "Carpeta eliminada",
      "folders.moveTo": "Mover a…",
      "folders.moveTitle": "Mover a carpeta",
      "folders.uploadHere": "Subir aquí",
      "folders.count": "{folders} carpetas · {media} elementos",
      "context.more": "Más acciones",
      "error.folderNotFound": "Carpeta no encontrada",
      "error.folderExists": "Ya existe una carpeta con ese nombre aquí",
      "error.folderMoveInvalid": "No se puede mover una carpeta a sí misma ni a una subcarpeta",
      "error.folderNameRequired": "Introduce un nombre de carpeta",
      "error.folderNameTooLong": "El nombre de la carpeta debe tener 100 caracteres o menos",
      'preset.high1080p': 'Alta calidad 1080p',
      'preset.standard720p': 'Estándar 720p',
      'preset.low480p': 'Bajo consumo 480p',

      'common.close': 'Cerrar',
      'common.cancel': 'Cancelar',
      'common.delete': 'Eliminar',
      'common.add': 'Añadir',
      'common.edit': 'Editar',
      'common.open': 'Abrir',
      'common.download': 'Descargar',
      'common.retry': 'Reintentar',
      'common.remove': 'Quitar',
      'common.refresh': 'Actualizar',
      'common.original': 'Original',
      'common.originalResolution': 'Resolución original',
      'common.loading': 'Cargando…',
      'common.none': 'Ninguno',

      'error.requestFailed': 'Error de solicitud ({status})',
      'error.fileNotFound': 'Archivo no encontrado',
      'error.uploadFailed': 'Error de subida',
      'error.badBody': 'Cuerpo de solicitud no válido',
      'error.uploadInterrupted': 'Subida interrumpida',
      'error.emptyFile': 'No se pueden subir archivos vacíos',
      'error.uploadResult': 'No se puede leer el resultado de la subida',
      'error.mediaNotFound': 'Medio no encontrado',
      'error.badRequest': 'Formato de solicitud no válido',
      'error.nameRequired': 'Introduce un nombre',
      'error.nameTooLong': 'El nombre debe tener 200 caracteres o menos',
      'error.notComic': 'No es un archivo de cómics',
      'error.pageNotFound': 'Página no encontrada',
      'error.videoOnly': 'Solo se pueden codificar vídeos',
      'error.presetRequired': 'Selecciona un ajuste de codificación',
      'error.encodingPresetNotFound': 'Ajuste de codificación no encontrado',
      'error.jobNotFound': 'Trabajo no encontrado',
      'error.cancelNotAllowed': 'Solo se pueden cancelar trabajos pendientes o en curso',
      'error.retryNotAllowed': 'Solo se pueden reintentar trabajos fallidos o cancelados',
      'error.cancelFirst': 'Cancela primero el trabajo en curso',
      'error.tagNameRequired': 'Introduce un nombre de etiqueta',
      'error.tagTooLong': 'La etiqueta debe tener 50 caracteres o menos',
      'error.tagExists': 'La etiqueta ya existe',
      'error.tagNotFound': 'Etiqueta no encontrada',
      'error.tagMissing': 'Una o más etiquetas no existen',
      'error.tagMissingSingle': 'La etiqueta no existe',
      'error.presetNameRequired': 'Introduce un nombre para el ajuste',
      'error.presetNameTooLong': 'El nombre del ajuste debe tener 50 caracteres o menos',
      'error.heightRange': 'La resolución vertical debe ser 144–4320, o 0 para mantener la original',
      'error.heightEven': 'La resolución vertical debe ser par',
      'error.crfRange': 'CRF debe estar entre 0 y 51',
      'error.audioRange': 'La tasa de bits de audio debe estar entre 32 y 512 kbps',
      'error.presetExists': 'El nombre del ajuste ya existe',
      'error.presetNotFound': 'Ajuste no encontrado',
      'error.concurrencyRange': 'Las codificaciones simultáneas deben estar entre 1 y 8',
      'error.defaultPresetMissing': 'El ajuste no existe',
      'error.wrongPassword': 'Contraseña incorrecta',
      'error.authRequired': 'Se requiere autenticación',
      'error.badContentLength': 'Cabecera Content-Length no válida',
      'error.bodyTooLarge': 'El cuerpo de la solicitud es demasiado grande',
      'error.bodyAborted': 'El cuerpo de la solicitud se interrumpió',
      'error.badRequestSimple': 'Solicitud incorrecta',
      'error.internal': 'Error interno del servidor',
      'error.archiveRead': 'No se puede leer el archivo',
      'error.invalidZip': 'No es un archivo ZIP válido',
      'error.noImages': 'El archivo no contiene páginas de imagen',
      'error.pageRead': 'No se puede leer la página',
      'error.ffmpegCrash': 'ffmpeg terminó de forma inesperada',
      'error.sourceMissing': 'Archivo original no encontrado',
      'error.ffmpegSpawn': 'No se pudo ejecutar ffmpeg',
      'error.transcodeInternal': 'Error interno durante la codificación',
      'error.jobThread': 'No se pudo iniciar el hilo del trabajo',
    },

    ja: {
      'app.title': 'Media Server',
      'auth.passwordPrompt': 'パスワードを入力してください',
      'auth.passwordPlaceholder': 'パスワード',
      'auth.login': 'ログイン',
      'auth.logout': 'ログアウト',
      'auth.loginFailed': 'ログインに失敗しました',
      'auth.connectFailed': 'サーバーに接続できません',
      'auth.required': '認証が必要です',

      'nav.media': 'メディア',
      'nav.comics': '漫画',
      'nav.jobs': 'エンコードジョブ',
      'nav.settings': '設定',
      'nav.searchPlaceholder': '名前で検索…',
      'nav.upload': '＋ アップロード',

      'upload.title': 'アップロード',
      'upload.subtitle': 'サイズ制限なし · ブラウザから直接ストリーミングします',
      'upload.closeTitle': '閉じる',
      'upload.drop': 'ファイルをドロップしてアップロード',
      'upload.cancelTitle': 'キャンセル / 非表示',
      'upload.waiting': '待機中',
      'upload.done': '完了',
      'upload.doneComic': '完了 · 漫画',
      'upload.doneTranscode': '完了 · エンコード待ち',
      'upload.cancelled': 'キャンセル済み',
      'upload.failed': '失敗',
      'upload.failedStatus': 'アップロード失敗 ({status})',
      'upload.networkError': 'ネットワークエラー',

      'media.count': '{count} 件',
      'media.allTags': 'すべてのタグ',
      'media.emptyFiltered': '条件に一致するメディアはありません。',
      'media.emptyAll': 'メディアはまだありません。ファイルをドラッグするか、アップロードボタンを押してください。',
      'media.empty': 'アップロードされたメディアはありません。',
      'media.loadMore': 'もっと読み込む',
      'media.deleteConfirm': '「{name}」を削除しますか？\n元ファイルとエンコード結果がすべて削除されます。',
      'media.deleted': '削除しました',
      'media.action.open': '開く',
      'media.action.read': '読む',
      'media.action.info': '情報',

      'kind.all': 'すべて',
      'kind.video': '動画',
      'kind.comic': '漫画',
      'kind.image': '画像',
      'kind.file': 'ファイル',
      'kind.other': 'その他',

      'status.pending': '待機中',
      'status.processing': 'エンコード中',
      'status.done': '完了',
      'status.failed': '失敗',
      'status.cancelled': 'キャンセル済み',

      'comics.title': '漫画アーカイブ',
      'comics.subtitle': 'ZIP/CBZを展開せずにそのまま読みます',
      'comics.empty': '漫画のZIP/CBZファイルはありません。',

      'reader.close': '✕ 閉じる',
      'reader.prev': '‹ 前へ',
      'reader.next': '次へ ›',
      'reader.jumpTitle': 'ページへ移動',
      'reader.fitScreen': '画面に合わせる',
      'reader.fitWidth': '幅に合わせる',
      'reader.pageAlt': 'ページ',
      'reader.pageError': 'ページを読み込めません。',

      'detail.rename': '名前を変更',
      'detail.renamePrompt': '新しい名前を入力してください',
      'detail.renamed': '名前を変更しました',
      'detail.tags': 'タグ',
      'detail.tagPlaceholder': 'タグを入力して Enter',
      'detail.add': '追加',
      'detail.encoding': 'エンコード',
      'detail.startEncoding': 'エンコード開始',
      'detail.downloadOriginal': '⬇ 元ファイルをダウンロード',
      'detail.noPreview': 'この形式はプレビューできません。ダウンロードして確認してください。',
      'detail.playbackWarning': 'この形式はブラウザで直接再生できない場合があります。エンコード済みのバージョンを選択してください。',
      'detail.noTranscodes': 'エンコードジョブはまだありません。',
      'detail.noTags': 'タグなし',
      'detail.noPresets': 'プリセットがありません',
      'detail.removeTagTitle': '削除',

      'info.kind': '種類',
      'info.size': 'サイズ',
      'info.filename': 'ファイル名',
      'info.resolution': '解像度',
      'info.duration': '長さ',
      'info.pages': 'ページ',
      'info.pageCount': '{count} ページ',
      'info.uploaded': 'アップロード',

      'jobs.title': 'エンコードジョブ',
      'jobs.empty': 'エンコードジョブはありません。',
      'jobs.cancel': 'キャンセル',
      'jobs.retry': '再試行',
      'jobs.delete': '削除',
      'jobs.open': '開く',
      'jobs.download': '⬇ ダウンロード',
      'jobs.audio': '音声 {kbps}kbps',
      'jobs.cancelToast': 'ジョブをキャンセルしました',
      'jobs.retryToast': 'ジョブを再びキューに入れました',
      'jobs.deleteConfirm': 'このエンコード結果を削除しますか？',
      'jobs.deleteToast': '削除しました',
      'jobs.presetRequired': '先にエンコードプリセットを追加してください',
      'jobs.startedToast': 'エンコードジョブを開始しました',

      'settings.encodingDefaults': 'エンコードの基本設定',
      'settings.autoTranscode': 'アップロードした動画を自動でエンコード',
      'settings.defaultPreset': 'デフォルトプリセット',
      'settings.concurrency': '同時エンコード数 (1～8)',
      'settings.save': '設定を保存',
      'settings.saveNote': '動画をアップロードするとデフォルトプリセットで自動エンコードされます。同時エンコード数はCPU/GPUの性能に合わせて調整してください。',
      'settings.presets': '画質プリセット',
      'settings.noPresets': 'プリセットがありません。',
      'settings.name': '名前',
      'settings.namePlaceholder': '例: モバイル 540p',
      'settings.height': '垂直解像度 (0=元のまま)',
      'settings.crf': 'CRF (低いほど高画質)',
      'settings.audio': 'オーディオビットレート (kbps)',
      'settings.saveEdit': 'プリセットの変更を保存',
      'settings.addPreset': 'プリセットを追加',
      'settings.tags': 'タグ管理',
      'settings.noTags': 'タグがありません。',
      'settings.newTagPlaceholder': '新しいタグ名',
      'settings.serverInfo': 'サーバー情報',
      'settings.infoUpload': '<b>アップロードサイズ制限なし</b> — ブラウザがファイルをサーバーへストリーミングし、メモリに全体を読み込みません。',
      'settings.infoComic': '<b>漫画を即時表示</b> — ZIP/CBZを展開せずにページ単位で配信します。',
      'settings.infoTranscode': '<b>非同期エンコード</b> — ffmpegのジョブキューがバックグラウンドで処理し、再起動後も待機中のジョブを続行します。',
      'settings.infoStream': '<b>動画ストリーミング</b> — HTTP Range リクエストに対応し、任意の位置へシークできます。',
      'settings.saved': '設定を保存しました',
      'settings.presetNameRequired': 'プリセット名を入力してください',
      'settings.presetUpdated': 'プリセットを更新しました',
      'settings.presetAdded': 'プリセットを追加しました',
      'settings.presetDeleteConfirm': 'このプリセットを削除しますか？作成済みのエンコード結果には影響しません。',
      'settings.presetDeleted': 'プリセットを削除しました',
      'settings.tagAdded': 'タグを追加しました',
      'settings.tagDeleteConfirm': 'このタグを削除しますか？すべてのメディアからタグが削除されます。',
      'settings.tagDeleted': 'タグを削除しました',
      'settings.language': '言語',
      'settings.loading': '読み込み中…',

      "upload.clearFinished": "完了した項目をすべて消去",
      "folders.root": "ルート",
      "folders.new": "新しいフォルダー",
      "folders.newPrompt": "フォルダー名を入力してください",
      "folders.rename": "名前を変更",
      "folders.renamePrompt": "新しいフォルダー名を入力してください",
      "folders.deleteConfirm": "フォルダー「{name}」と中身をすべて削除しますか？",
      "folders.created": "フォルダーを作成しました",
      "folders.renamed": "フォルダー名を変更しました",
      "folders.moved": "移動しました",
      "folders.deleted": "フォルダーを削除しました",
      "folders.moveTo": "移動先…",
      "folders.moveTitle": "フォルダーへ移動",
      "folders.uploadHere": "ここにアップロード",
      "folders.count": "フォルダー {folders} 件 · アイテム {media} 件",
      "context.more": "その他の操作",
      "error.folderNotFound": "フォルダーが見つかりません",
      "error.folderExists": "同じ場所にすでに存在するフォルダーです",
      "error.folderMoveInvalid": "フォルダーを自分自身やサブフォルダーへ移動できません",
      "error.folderNameRequired": "フォルダー名を入力してください",
      "error.folderNameTooLong": "フォルダー名は100文字以内にしてください",
      'preset.high1080p': '高画質 1080p',
      'preset.standard720p': '標準 720p',
      'preset.low480p': '低容量 480p',

      'common.close': '閉じる',
      'common.cancel': 'キャンセル',
      'common.delete': '削除',
      'common.add': '追加',
      'common.edit': '編集',
      'common.open': '開く',
      'common.download': 'ダウンロード',
      'common.retry': '再試行',
      'common.remove': '削除',
      'common.refresh': '更新',
      'common.original': '元のファイル',
      'common.originalResolution': '元の解像度',
      'common.loading': '読み込み中…',
      'common.none': 'なし',

      'error.requestFailed': 'リクエスト失敗 ({status})',
      'error.fileNotFound': 'ファイルが見つかりません',
      'error.uploadFailed': 'アップロードに失敗しました',
      'error.badBody': 'リクエスト本文が不正です',
      'error.uploadInterrupted': 'アップロードが中断されました',
      'error.emptyFile': '空のファイルはアップロードできません',
      'error.uploadResult': 'アップロード結果を読み込めません',
      'error.mediaNotFound': 'メディアが見つかりません',
      'error.badRequest': 'リクエスト形式が正しくありません',
      'error.nameRequired': '名前を入力してください',
      'error.nameTooLong': '名前は200文字以内にしてください',
      'error.notComic': '漫画アーカイブではありません',
      'error.pageNotFound': 'ページが見つかりません',
      'error.videoOnly': 'エンコードできるのは動画ファイルのみです',
      'error.presetRequired': 'エンコードプリセットを選択してください',
      'error.encodingPresetNotFound': 'エンコードプリセットが見つかりません',
      'error.jobNotFound': 'ジョブが見つかりません',
      'error.cancelNotAllowed': '待機中または実行中のジョブのみキャンセルできます',
      'error.retryNotAllowed': '失敗またはキャンセルされたジョブのみ再試行できます',
      'error.cancelFirst': '実行中のジョブを先にキャンセルしてください',
      'error.tagNameRequired': 'タグ名を入力してください',
      'error.tagTooLong': 'タグは50文字以内にしてください',
      'error.tagExists': 'すでに存在するタグです',
      'error.tagNotFound': 'タグが見つかりません',
      'error.tagMissing': '存在しないタグが含まれています',
      'error.tagMissingSingle': '存在しないタグです',
      'error.presetNameRequired': 'プリセット名を入力してください',
      'error.presetNameTooLong': 'プリセット名は50文字以内にしてください',
      'error.heightRange': '垂直解像度は144～4320、または0（元のまま）にしてください',
      'error.heightEven': '垂直解像度は偶数にしてください',
      'error.crfRange': 'CRFは0～51の範囲にしてください',
      'error.audioRange': 'オーディオビットレートは32～512 kbpsにしてください',
      'error.presetExists': 'すでに存在するプリセット名です',
      'error.presetNotFound': 'プリセットが見つかりません',
      'error.concurrencyRange': '同時エンコード数は1～8にしてください',
      'error.defaultPresetMissing': '存在しないプリセットです',
      'error.wrongPassword': 'パスワードが正しくありません',
      'error.authRequired': '認証が必要です',
      'error.badContentLength': 'Content-Length ヘッダーが不正です',
      'error.bodyTooLarge': 'リクエスト本文が大きすぎます',
      'error.bodyAborted': 'リクエスト本文が中断されました',
      'error.badRequestSimple': '不正なリクエストです',
      'error.internal': 'サーバー内部エラーが発生しました',
      'error.archiveRead': 'アーカイブを読み込めません',
      'error.invalidZip': '有効なZIPファイルではありません',
      'error.noImages': 'アーカイブに画像ページがありません',
      'error.pageRead': 'ページを読み込めません',
      'error.ffmpegCrash': 'ffmpegが異常終了しました',
      'error.sourceMissing': '元のファイルが見つかりません',
      'error.ffmpegSpawn': 'ffmpegの実行に失敗しました',
      'error.transcodeInternal': 'エンコード中に内部エラーが発生しました',
      'error.jobThread': 'ジョブスレッドを開始できませんでした',
    },
  };

  // Backend detail strings (stored in Korean) mapped to translation keys.
  const ERROR_KEYS = {
    '파일을 찾을 수 없습니다': 'error.fileNotFound',
    '업로드에 실패했습니다': 'error.uploadFailed',
    '잘못된 요청 본문입니다': 'error.badBody',
    '업로드가 중단되었습니다': 'error.uploadInterrupted',
    '빈 파일은 업로드할 수 없습니다': 'error.emptyFile',
    '업로드 결과를 읽을 수 없습니다': 'error.uploadResult',
    '미디어를 찾을 수 없습니다': 'error.mediaNotFound',
    '요청 형식이 올바르지 않습니다': 'error.badRequest',
    '이름을 입력하세요': 'error.nameRequired',
    '이름은 200자 이하여야 합니다': 'error.nameTooLong',
    '만화 아카이브가 아닙니다': 'error.notComic',
    '페이지를 찾을 수 없습니다': 'error.pageNotFound',
    '영상 파일만 인코딩할 수 있습니다': 'error.videoOnly',
    '인코딩 프리셋을 선택하세요': 'error.presetRequired',
    '인코딩 프리셋을 찾을 수 없습니다': 'error.encodingPresetNotFound',
    '작업을 찾을 수 없습니다': 'error.jobNotFound',
    '대기 또는 진행 중인 작업만 취소할 수 있습니다': 'error.cancelNotAllowed',
    '실패 또는 취소된 작업만 재시도할 수 있습니다': 'error.retryNotAllowed',
    '진행 중인 작업은 먼저 취소하세요': 'error.cancelFirst',
    '태그 이름을 입력하세요': 'error.tagNameRequired',
    '태그는 50자 이하여야 합니다': 'error.tagTooLong',
    '이미 존재하는 태그입니다': 'error.tagExists',
    '태그를 찾을 수 없습니다': 'error.tagNotFound',
    '존재하지 않는 태그가 포함되어 있습니다': 'error.tagMissing',
    '존재하지 않는 태그입니다': 'error.tagMissingSingle',
    '프리셋 이름을 입력하세요': 'error.presetNameRequired',
    '프리셋 이름은 50자 이하여야 합니다': 'error.presetNameTooLong',
    '세로 해상도는 144~4320 또는 0(원본 유지)이어야 합니다': 'error.heightRange',
    '세로 해상도는 짝수여야 합니다': 'error.heightEven',
    'CRF는 0~51 사이여야 합니다': 'error.crfRange',
    '오디오 비트레이트는 32~512 kbps 사이여야 합니다': 'error.audioRange',
    '이미 존재하는 프리셋 이름입니다': 'error.presetExists',
    '프리셋을 찾을 수 없습니다': 'error.presetNotFound',
    '동시 인코딩 수는 1~8 사이여야 합니다': 'error.concurrencyRange',
    '존재하지 않는 프리셋입니다': 'error.defaultPresetMissing',
    '비밀번호가 올바르지 않습니다': 'error.wrongPassword',
    '인증이 필요합니다': 'error.authRequired',
    '잘못된 Content-Length 헤더입니다': 'error.badContentLength',
    '요청 본문이 너무 큽니다': 'error.bodyTooLarge',
    '요청 본문이 중단되었습니다': 'error.bodyAborted',
    '잘못된 요청입니다': 'error.badRequestSimple',
    '서버 내부 오류가 발생했습니다': 'error.internal',
    '아카이브를 읽을 수 없습니다': 'error.archiveRead',
    '올바른 ZIP 파일이 아닙니다': 'error.invalidZip',
    '아카이브에 이미지 페이지가 없습니다': 'error.noImages',
    '페이지를 읽을 수 없습니다': 'error.pageRead',
    'ffmpeg가 비정상 종료되었습니다': 'error.ffmpegCrash',
    '원본 파일을 찾을 수 없습니다': 'error.sourceMissing',
    'ffmpeg 실행에 실패했습니다': 'error.ffmpegSpawn',
    '인코딩 중 내부 오류가 발생했습니다': 'error.transcodeInternal',
    '작업 스레드를 시작하지 못했습니다': 'error.jobThread',
    '폴더를 찾을 수 없습니다': 'error.folderNotFound',
    '같은 위치에 이미 존재하는 폴더입니다': 'error.folderExists',
    '폴더를 자기 자신이나 하위 폴더로 이동할 수 없습니다': 'error.folderMoveInvalid',
    '폴더 이름을 입력하세요': 'error.folderNameRequired',
    '폴더 이름은 100자 이하여야 합니다': 'error.folderNameTooLong',
  };

  const DEFAULT_PRESET_KEYS = {
    '고화질 1080p': 'preset.high1080p',
    '표준 720p': 'preset.standard720p',
    '저용량 480p': 'preset.low480p',
  };

  let current = config.fallbackLanguage;

  function isSupported(code) {
    return config.supportedLanguages.indexOf(code) !== -1;
  }

  function baseLanguage(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw.toLowerCase().replace(/_/g, '-').split('-')[0];
  }

  /**
   * Resolve a requested language tag to a supported language code.
   * Unsupported languages are routed to the fallback language (English).
   */
  function resolveLanguage(raw) {
    const base = baseLanguage(raw);
    if (isSupported(base)) return base;
    return isSupported(config.fallbackLanguage) ? config.fallbackLanguage : 'en';
  }

  function readStoredLanguage() {
    try {
      return global.localStorage ? global.localStorage.getItem(config.storageKey) : null;
    } catch (_) {
      return null;
    }
  }

  function writeStoredLanguage(code) {
    try {
      if (global.localStorage) global.localStorage.setItem(config.storageKey, code);
    } catch (_) {
      /* storage may be unavailable (private mode) */
    }
  }

  function detectLanguage() {
    try {
      const params = new URLSearchParams(global.location.search || '');
      const queryLang = params.get('lang');
      if (queryLang) {
        const resolved = resolveLanguage(queryLang);
        writeStoredLanguage(resolved);
        return resolved;
      }
    } catch (_) {
      /* ignore URL parsing errors */
    }
    const stored = readStoredLanguage();
    if (stored) return resolveLanguage(stored);
    const nav = global.navigator || {};
    const candidates = [];
    if (Array.isArray(nav.languages)) candidates.push.apply(candidates, nav.languages);
    if (nav.language) candidates.push(nav.language);
    for (let i = 0; i < candidates.length; i++) {
      const base = baseLanguage(candidates[i]);
      if (isSupported(base)) return base;
    }
    // No supported browser language: route to English fallback.
    return resolveLanguage('');
  }

  function t(key, vars) {
    const active = messages[current] || messages[config.fallbackLanguage] || {};
    const fallback = messages[config.fallbackLanguage] || messages.en || {};
    let text = active[key];
    if (text === undefined || text === null) text = fallback[key];
    if (text === undefined || text === null) text = messages.en[key];
    if (text === undefined || text === null) return key;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, function replaceVar(_, name) {
      return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : `{${name}}`;
    });
  }

  function translateError(detail) {
    if (!detail) return '';
    const text = String(detail);
    const key = ERROR_KEYS[text];
    if (!key) return text;
    return t(key);
  }

  function apply(root) {
    const scope = root || global.document;
    if (!scope || !scope.querySelectorAll) return;
    if (global.document && global.document.documentElement) {
      global.document.documentElement.lang = current;
    }
    scope.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    scope.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
    scope.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
    });
    if (scope.title !== undefined && global.document && scope === global.document) {
      global.document.title = t('app.title');
    }
  }

  function init() {
    current = detectLanguage();
    if (global.document && global.document.documentElement) {
      global.document.documentElement.lang = current;
    }
    return current;
  }

  const api = {
    config: Object.freeze({
      supportedLanguages: config.supportedLanguages.slice(),
      fallbackLanguage: config.fallbackLanguage,
      defaultLanguage: config.defaultLanguage,
      storageKey: config.storageKey,
    }),
    languages: function languages() {
      return config.supportedLanguages.map(function (code) {
        return { code: code, label: LANGUAGE_LABELS[code] || code, locale: LOCALES[code] || code };
      });
    },
    language: function language() { return current; },
    locale: function locale() { return LOCALES[current] || LOCALES[config.fallbackLanguage] || 'en-US'; },
    resolveLanguage: resolveLanguage,
    isSupported: function isSupportedLanguage(code) { return isSupported(baseLanguage(code)); },
    t: t,
    translateError: translateError,
    translatePresetName: function translatePresetName(name) {
      const key = DEFAULT_PRESET_KEYS[name];
      return key ? t(key) : name;
    },
    apply: apply,
    init: init,
    setLanguage: function setLanguage(raw) {
      const next = resolveLanguage(raw);
      current = next;
      writeStoredLanguage(next);
      if (global.document && global.document.documentElement) {
        global.document.documentElement.lang = next;
      }
      if (global.document && typeof global.CustomEvent === 'function') {
        global.document.dispatchEvent(new global.CustomEvent('i18n:change', { detail: { language: next } }));
      }
      return next;
    },
  };

  global.I18n = api;
  api.init();
  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', function () { api.apply(global.document); });
    } else {
      api.apply(global.document);
    }
  }
})(window);
