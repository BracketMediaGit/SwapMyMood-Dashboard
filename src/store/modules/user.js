import { getToken, setToken, removeToken } from '@/utils/auth'
import router, { resetRouter } from '@/router'
import authService from '@/services/auth'
// import { Message } from 'element-ui'

const state = {
  token: getToken(),
  name: '',
  avatar: '',
  introduction: '',
  roles: [],
  users: []
}

const mutations = {
  SET_TOKEN: (state, token) => {
    state.token = token
  },
  SET_INTRODUCTION: (state, introduction) => {
    state.introduction = introduction
  },
  SET_NAME: (state, name) => {
    state.name = name
  },
  SET_AVATAR: (state, avatar) => {
    state.avatar = avatar
  },
  SET_ROLES: (state, roles) => {
    state.roles = roles
  },
  SET_USERS: (state, users) => {
    state.users = users
  }
}

const actions = {
  login ({ commit }, userInfo) {
    const { email, password, invitationId } = userInfo
    const hasDashboardAccess = token => {
      const jwtPayload = JSON.parse(atob(token.split('.')[1]))
      const roles = jwtPayload.roles || (jwtPayload.role ? [jwtPayload.role.name] : [])
      return roles.includes('root') || roles.includes('linkedAccount')
    }
    return new Promise((resolve, reject) => {
      authService.authenticate(email, password).then(async response => {
        let { data } = response

        // An app user accepting an invitation doesn't have the linkedAccount role yet: accepting adds it,
        // then we log in again so the new token carries the role.
        if (!hasDashboardAccess(data.token) && invitationId) {
          const linkedAccountsService = require('@/services/linkedAccounts').default
          setToken(data.token)
          try {
            await linkedAccountsService.acceptInvitation(invitationId)
          } catch (err) {
            removeToken()
            return reject(err || { detail: 'Error accepting invitation' })
          }
          data = (await authService.authenticate(email, password)).data
          userInfo.invitationAccepted = true
        }

        if (!hasDashboardAccess(data.token)) {
          reject({ detail: 'This account does not have access to the dashboard. Please log in from the mobile app.' })
          return
        }

        commit('SET_TOKEN', data.token)
        setToken(data.token)
        resolve()
      }).catch(error => {
        reject(error)
      })
    })
  },
  // user login
  // login({ commit }, userInfo) {
  //   const { username, password } = userInfo
  //   return new Promise((resolve, reject) => {
  //     login({ username: username.trim(), password: password }).then(response => {
  //       const { data } = response
  //       commit('SET_TOKEN', data.token)
  //       setToken(data.token)
  //       resolve()
  //     }).catch(error => {
  //       reject(error)
  //     })
  //   })
  // },

  // get user info
  getInfo ({ commit, state }) {
    return new Promise((resolve, reject) => {
      const user = JSON.parse(atob(state.token.split('.')[1]))

      if (!user) {
        reject('Verification failed, please Login again.')
      }

      const roles = user.roles || (user.role ? [user.role.name] : [])

      if (!roles || roles.length <= 0) {
        reject('getInfo: roles must be a non-null array!')
      }

      commit('SET_ROLES', roles)
      commit('SET_NAME', user.email)

      resolve(user)
    })
  },

  // getInfo ({ commit, state }) {
  //   return new Promise((resolve, reject) => {
  //     getInfo(state.token).then(response => {
  //       const { data } = response

  //       if (!data) {
  //         reject('Verification failed, please Login again.')
  //       }

  //       const { roles, name, avatar, introduction } = data

  //       // roles must be a non-empty array
  //       if (!roles || roles.length <= 0) {
  //         reject('getInfo: roles must be a non-null array!')
  //       }

  //       commit('SET_ROLES', roles)
  //       commit('SET_NAME', name)
  //       commit('SET_AVATAR', avatar)
  //       commit('SET_INTRODUCTION', introduction)
  //       resolve(data)
  //     }).catch(error => {
  //       reject(error)
  //     })
  //   })
  // },

  // user logout
  logout ({ commit, state, dispatch }) {
    return new Promise((resolve, reject) => {
      commit('SET_TOKEN', '')
      commit('SET_ROLES', [])
      commit('SET_USERS', [])
      removeToken()
      authService.clear()
      resetRouter()

      // reset visited views and cached views
      // to fixed https://github.com/PanJiaChen/vue-element-admin/issues/2485
      dispatch('tagsView/delAllViews', null, { root: true })

      // Clear all user-related data to prevent data leakage between sessions in the same browser, for example the root user logs out,
      // then a linkedaccount user logs in on the same browser instance and can see the list with all users instead of only their contacts
      commit('statistics/SET_STATISTICS', {}, { root: true })
      commit('swap/SET_SWAPS', [], { root: true })
      commit('emotionCycle/SET_EC', [], { root: true })
      commit('survey/SET_SURVEYS', [], { root: true })
      commit('detail/SET_DATA', { swaps: [], emotionCycles: [], surveys: [] }, { root: true })

      resolve()
    })
  },

  // remove token
  resetToken ({ commit }) {
    return new Promise(resolve => {
      commit('SET_TOKEN', '')
      commit('SET_ROLES', [])
      removeToken()
      resolve()
    })
  },

  // dynamically modify permissions
  changeRoles ({ commit, dispatch }, role) {
    return new Promise(async resolve => {
      const token = role + '-token'

      commit('SET_TOKEN', token)
      setToken(token)

      const { roles } = await dispatch('getInfo')

      resetRouter()

      // generate accessible routes map based on roles
      const accessRoutes = await dispatch('permission/generateRoutes', roles, { root: true })

      // dynamically add accessible routes
      router.addRoutes(accessRoutes)

      // reset visited views and cached views
      dispatch('tagsView/delAllViews', null, { root: true })

      resolve()
    })
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}
