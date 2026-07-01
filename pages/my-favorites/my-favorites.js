Page({
  data: {
    favoritesList: []
  },

  onShow() {
    this.loadFavorites();
  },

  loadFavorites() {
    wx.showLoading({ title: '加载中...', mask: true });
    // 模拟数据（实际需要从数据库获取）
    setTimeout(() => {
      wx.hideLoading();
      this.setData({
        favoritesList: [
          { _id: '1', title: '校园晨光', author: '小明', coverUrl: '' },
          { _id: '2', title: '食堂美食', author: '小华', coverUrl: '' }
        ]
      });
    }, 500);
  }
});