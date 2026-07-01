Page({
  data: {
    fansList: []
  },

  onShow() {
    this.loadFans();
  },

  loadFans() {
    wx.showLoading({ title: '加载中...', mask: true });
    // 模拟数据（实际需要从数据库获取）
    setTimeout(() => {
      wx.hideLoading();
      this.setData({
        fansList: [
          { _id: '1', nickName: '小明同学', openid: 'xxx1', avatarUrl: '' },
          { _id: '2', nickName: '小华', openid: 'xxx2', avatarUrl: '' }
        ]
      });
    }, 500);
  }
});