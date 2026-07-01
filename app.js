App({
  globalData: {
    openid: null,
    userInfo: null,
    currentVideoId: null  // 🔥 新增：用于评论页传递视频ID
  },

  onLaunch() {
    // 初始化云开发
    wx.cloud.init({
      env: 'cloud1-d6g1vz4m8819e7558',
      traceUser: true
    });

    // 调用云函数获取用户openid
    wx.cloud.callFunction({
      name: 'login',
      success: res => {
        this.globalData.openid = res.result.openid;
        console.log('✅ 获取openid成功:', this.globalData.openid);
      },
      fail: err => {
        console.error('❌ 获取openid失败:', err);
        this.globalData.openid = 'temp_' + Date.now();
      }
    });
  }
});