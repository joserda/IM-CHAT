/**
 * 文件配置
 */

// 头像配置
export const AVATAR_CONFIG = {
  // 头像最大尺寸(字节)
  maxSize: 5 * 1024 * 1024, // 5MB
  
  // 允许的文件类型
  allowedTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  
  // 压缩选项
  compressOptions: {
    quality: 80, // 压缩质量
    width: 400,  // 最大宽度
    height: 400  // 最大高度
  },
  
  // 默认头像路径
  defaultUserAvatar: '/static/default-avatar.png',
  defaultGroupAvatar: '/static/default-group.png',
  
  // 头像上传接口 - 将要修改为OSS直传
  userAvatarUploadUrl: '/avatar/user',
  groupAvatarUploadUrl: '/avatar/group/',
}

// 附件配置
export const ATTACHMENT_CONFIG = {
  // 最大尺寸(字节)
  maxSize: 20 * 1024 * 1024, // 20MB
  
  // 允许的文件类型
  allowedTypes: {
    image: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    document: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'],
    audio: ['mp3', 'wav', 'ogg', 'flac', 'aac'],
    video: ['mp4', 'mov', 'avi', 'mkv', 'webm']
  },
  
  // 文件类型图标
  typeIcons: {
    image: '/static/file-icons/image.png',
    document: '/static/file-icons/document.png',
    pdf: '/static/file-icons/pdf.png',
    excel: '/static/file-icons/excel.png',
    word: '/static/file-icons/word.png',
    ppt: '/static/file-icons/ppt.png',
    audio: '/static/file-icons/audio.png',
    video: '/static/file-icons/video.png',
    default: '/static/file-icons/file.png'
  },
  
  // 上传接口
  uploadUrl: '/files',
  
  // 下载接口
  downloadUrlPrefix: '/files/'
}

// 获取文件类型图标
export const getFileTypeIcon = (fileName) => {
  if (!fileName) return ATTACHMENT_CONFIG.typeIcons.default
  
  const extension = fileName.split('.').pop().toLowerCase()
  
  // 根据扩展名判断文件类型
  if (ATTACHMENT_CONFIG.allowedTypes.image.includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.image
  } else if (['pdf'].includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.pdf
  } else if (['doc', 'docx'].includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.word
  } else if (['xls', 'xlsx'].includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.excel
  } else if (['ppt', 'pptx'].includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.ppt
  } else if (ATTACHMENT_CONFIG.allowedTypes.audio.includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.audio
  } else if (ATTACHMENT_CONFIG.allowedTypes.video.includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.video
  } else if (ATTACHMENT_CONFIG.allowedTypes.document.includes(extension)) {
    return ATTACHMENT_CONFIG.typeIcons.document
  }
  
  return ATTACHMENT_CONFIG.typeIcons.default
}

// 格式化文件大小
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 阿里云OSS配置
export const OSS_CONFIG = {
  // 区域
  region: 'oss-cn-huabei',
  
  // 访问密钥ID和Secret在后端配置
  accessKeyId: '',
  
  // 存储桶名称
  bucket: 'ibbook-bucket',
  
  // OSS域名
  domain: 'https://ibbook-bucket.oss-cn-huabei.aliyuncs.com',
  
  // 存储目录
  dir: {
    avatars: 'avatars/',
    groupAvatars: 'group-avatars/',
    attachments: 'attachments/'
  }
}

// 检查URL是否为OSS URL
export const isOssUrl = (url) => {
  if (!url) return false;
  return url.includes('.aliyuncs.com/') || 
         (OSS_CONFIG.domain && url.includes(OSS_CONFIG.domain));
}

// 获取图片完整URL（兼容本地路径和OSS URL）
export const getFullImageUrl = (url, baseUrl) => {
  if (!url) {
    console.warn('文件URL为空');
    return '';
  }
  
  console.log('处理文件URL:', url);
  
  try {
    // 如果是完整URL（包括OSS URL），直接返回
    if (url.startsWith('http://') || url.startsWith('https://')) {
      console.log('完整URL，直接返回:', url);
      return url;
    }
    
    // 如果已经包含OSS域名的一部分但不是完整URL
    if (url.includes('.aliyuncs.com') || 
        url.includes(OSS_CONFIG.bucket) || 
        url.includes('-bucket.oss-')) {
      
      // 尝试构建正确的OSS URL
      if (url.includes(OSS_CONFIG.domain)) {
        console.log('已包含OSS域名:', url);
        return url;
      }
      
      // 如果是bucket名称+文件路径，需要添加完整域名前缀
      if (url.startsWith(OSS_CONFIG.bucket)) {
        const fullUrl = `https://${url}`;
        console.log('添加https前缀:', fullUrl);
        return fullUrl;
      }
      
      // 如果只有部分URL（可能是objectName），添加完整OSS前缀
      const fullUrl = url.includes('https://') ? url : `${OSS_CONFIG.domain}/${url.replace(/^\//, '')}`;
      console.log('构建完整OSS URL:', fullUrl);
      return fullUrl;
    }
    
    // 如果是本地静态资源路径
    if (url.startsWith('/static/')) {
      console.log('本地静态资源:', url);
      return url;
    }
    
    // 如果是相对路径，拼接baseUrl
    const fullUrl = baseUrl + (url.startsWith('/') ? url : '/' + url);
    console.log('拼接相对路径:', fullUrl);
    return fullUrl;
  } catch (error) {
    console.error('处理文件URL时出错:', error, '原始URL:', url);
    // 出错时返回原始URL，避免空白
    return url;
  }
} 