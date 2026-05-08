// 导出所有API
import * as userApi from './user'
import * as friendshipApi from './friendship'
import * as messageApi from './message'
import * as groupApi from './group'
import * as momentApi from './moment'

export {
  userApi,
  friendshipApi,
  messageApi,
  groupApi,
  momentApi
}

// 默认导出所有API对象
export default {
  user: userApi,
  friendship: friendshipApi,
  message: messageApi,
  group: groupApi,
  moment: momentApi
} 