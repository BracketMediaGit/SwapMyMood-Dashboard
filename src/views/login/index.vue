<template>
  <div class="login-container">
    <el-form ref="loginForm" :model="loginForm" :rules="loginRules" class="login-form" autocomplete="on" label-position="left">

      <div class="logo-container">
        <img :src="logo" alt="SwapMyMood Logo" class="logo">
      </div>

      <el-form-item prop="email">
        <span class="svg-container">
          <svg-icon icon-class="email" />
        </span>
        <el-input
          ref="email"
          v-model="loginForm.email"
          placeholder="Email"
          name="email"
          type="text"
          tabindex="1"
          autocomplete="on"
        />
      </el-form-item>

      <el-tooltip v-model="capsTooltip" content="Caps lock is On" placement="right" manual>
        <el-form-item prop="password">
          <span class="svg-container">
            <svg-icon icon-class="password" />
          </span>
          <el-input
            :key="passwordType"
            ref="password"
            v-model="loginForm.password"
            :type="passwordType"
            placeholder="Password"
            name="password"
            tabindex="2"
            autocomplete="on"
            @keyup.native="checkCapslock"
            @blur="capsTooltip = false"
            @keyup.enter.native="handleLogin"
          />
          <span class="show-pwd" @click="showPwd">
            <svg-icon :icon-class="passwordType === 'password' ? 'eye' : 'eye-open'" />
          </span>
        </el-form-item>
      </el-tooltip>

      <el-button :loading="loading" type="primary" style="width:100%;margin-bottom:16px;" @click.native.prevent="handleLogin">Login</el-button>

      <div style="text-align:center;margin-bottom:30px;">
        <span class="forgot-link" @click="showForgotDialog = true">I forgot my password</span>
      </div>

    </el-form>

    <el-dialog title="Reset Password" :visible.sync="showForgotDialog" width="400px" append-to-body custom-class="dark-dialog">
      <el-input v-model="forgotEmail" placeholder="Enter your email" type="email" />
      <span slot="footer">
        <el-button @click="showForgotDialog = false">Cancel</el-button>
        <el-button type="primary" :loading="forgotLoading" @click="handleForgotPassword">Send reset email</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
// import { validUsername } from '@/utils/validate'
import logo from '@/assets/images/logo_transparent.png'

export default {
  name: 'Login',
  data () {
    // const validateUsername = (rule, value, callback) => {
    //   if (!validUsername(value)) {
    //     callback(new Error('Please enter the correct user name'))
    //   } else {
    //     callback()
    //   }
    // }
    const validatePassword = (rule, value, callback) => {
      if (value.length < 6) {
        callback(new Error('The password can not be less than 6 digits'))
      } else {
        callback()
      }
    }
    return {
      loginForm: {
        email: '',
        password: ''
      },
      loginRules: {
        username: [{ required: true, trigger: 'blur' }],
        password: [{ required: true, trigger: 'blur', validator: validatePassword }]
      },
      passwordType: 'password',
      capsTooltip: false,
      loading: false,
      showDialog: false,
      redirect: undefined,
      otherQuery: {},
      logo,
      showForgotDialog: false,
      forgotEmail: '',
      forgotLoading: false
    }
  },
  watch: {
    $route: {
      handler: function (route) {
        const query = route.query
        if (query) {
          this.redirect = query.redirect
          this.otherQuery = this.getOtherQuery(query)
        }
      },
      immediate: true
    }
  },
  created () {
    // Pre-fill email if coming from invitation
    if (this.$route.query.email) {
      this.loginForm.email = this.$route.query.email
    }
  },
  mounted () {
    if (this.loginForm.username === '') {
      this.$refs.username.focus()
    } else if (this.loginForm.password === '') {
      this.$refs.password.focus()
    }
  },
  methods: {
    checkCapslock (e) {
      const { key } = e
      this.capsTooltip = key && key.length === 1 && (key >= 'A' && key <= 'Z')
    },
    showPwd () {
      if (this.passwordType === 'password') {
        this.passwordType = ''
      } else {
        this.passwordType = 'password'
      }
      this.$nextTick(() => {
        this.$refs.password.focus()
      })
    },
    handleLogin () {
      this.loading = true
      const invitationId = this.$route.query.invitationId
      const loginInfo = { ...this.loginForm, invitationId }
      this.$store.dispatch('user/login', loginInfo)
        .then(() => {
          // The API only lets the invitation's own recipient (by email) accept it.
          // If coming from invitation, accept it after successful login (the store already did it for app users)
          if (invitationId) {
            const linkedAccountsService = require('@/services/linkedAccounts').default
            const accept = loginInfo.invitationAccepted ? Promise.resolve() : linkedAccountsService.acceptInvitation(invitationId)
            return accept
              .then(() => {
                this.$message.success('Invitation accepted successfully!')
                this.$router.push({ path: '/user/index' })
                this.loading = false
              })
              .catch(err => {
                this.$message.error(err.detail || 'Error accepting invitation')
                this.$router.push({ path: this.redirect || '/', query: this.otherQuery })
                this.loading = false
              })
          } else {
            this.$router.push({ path: this.redirect || '/', query: this.otherQuery })
            this.loading = false
          }
        })
        .catch(err => {
          // Errors from the underlying HTTP call (wrong password, etc.) already show a
          // message via the api.js response interceptor. This only covers rejections raised
          // after a successful HTTP response (e.g. the account has no dashboard access),
          // which would otherwise fail silently - the screen just stops loading with no explanation.
          if (err && err.detail && !err.status) {
            this.$message.error(err.detail)
          }
          this.loading = false
        })
    },
    handleForgotPassword () {
      if (!this.forgotEmail) {
        this.$message.warning('Please enter your email')
        return
      }
      this.forgotLoading = true
      const userService = require('@/services/user').default
      userService.resetPassword(this.forgotEmail)
        .then(() => {
          this.$message.success('Reset email sent. Check your inbox.')
          this.showForgotDialog = false
          this.forgotEmail = ''
        })
        .catch(err => {
          this.$message.error(err.detail || err.message || 'Error sending reset email')
        })
        .finally(() => { this.forgotLoading = false })
    },
    getOtherQuery (query) {
      return Object.keys(query).reduce((acc, cur) => {
        if (cur !== 'redirect') {
          acc[cur] = query[cur]
        }
        return acc
      }, {})
    }
  }
}
</script>

<style lang="scss">
/* 修复input 背景不协调 和光标变色 */
/* Detail see https://github.com/PanJiaChen/vue-element-admin/pull/927 */

$bg:#283443;
$light_gray:#fff;
$cursor: #fff;

@supports (-webkit-mask: none) and (not (cater-color: $cursor)) {
  .login-container .el-input input {
    color: $cursor;
  }
}

.dark-dialog {
  .el-dialog__header {
    background: #2d3a4b;
    .el-dialog__title { color: #eee; font-weight: bold; }
    .el-dialog__headerbtn .el-dialog__close { color: #eee; }
  }
  .el-dialog__body {
    background: #2d3a4b;
    .el-input__inner {
      background: rgba(0,0,0,0.2);
      border-color: rgba(255,255,255,0.1);
      color: #fff;
      &::placeholder { color: rgba(255,255,255,0.4); }
    }
  }
  .el-dialog__footer {
    background: #2d3a4b;
  }
}

/* reset element-ui css */
.login-container {
  .el-input {
    display: inline-block;
    height: 47px;
    width: 85%;

    input {
      background: transparent;
      border: 0px;
      -webkit-appearance: none;
      appearance: none;
      border-radius: 0px;
      padding: 12px 5px 12px 15px;
      color: $light_gray;
      height: 47px;
      caret-color: $cursor;

      &:-webkit-autofill {
        box-shadow: 0 0 0px 1000px $bg inset !important;
        -webkit-text-fill-color: $cursor !important;
      }
    }
  }

  .el-form-item {
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(0, 0, 0, 0.1);
    border-radius: 5px;
    color: #454545;
  }
}
</style>

<style lang="scss" scoped>
$bg:#2d3a4b;
$dark_gray:#889aa4;
$light_gray:#eee;

.login-container {
  min-height: 100%;
  width: 100%;
  background-color: $bg;
  overflow: hidden;

  .login-form {
    position: relative;
    width: 520px;
    max-width: 100%;
    padding: 160px 35px 0;
    margin: 0 auto;
    overflow: hidden;
  }

  .tips {
    font-size: 14px;
    color: #fff;
    margin-bottom: 10px;

    span {
      &:first-of-type {
        margin-right: 16px;
      }
    }
  }

  .svg-container {
    padding: 6px 5px 6px 15px;
    color: $dark_gray;
    vertical-align: middle;
    width: 30px;
    display: inline-block;
  }

  .logo-container {
    position: relative;
    margin-bottom: 20px;
    text-align: center;

    .logo {
      width: 60%;
      height: auto;
    }
  }

  .title-container {
    position: relative;

    .title {
      font-size: 26px;
      color: $light_gray;
      margin: 0px auto 40px auto;
      text-align: center;
      font-weight: bold;
    }
  }

  .forgot-link {
    color: $dark_gray;
    font-size: 13px;
    cursor: pointer;
    &:hover { color: $light_gray; text-decoration: underline; }
  }

  .show-pwd {
    position: absolute;
    right: 10px;
    top: 7px;
    font-size: 16px;
    color: $dark_gray;
    cursor: pointer;
    user-select: none;
  }

  .thirdparty-button {
    position: absolute;
    right: 0;
    bottom: 6px;
  }

  @media only screen and (max-width: 470px) {
    .thirdparty-button {
      display: none;
    }
  }
}
</style>
