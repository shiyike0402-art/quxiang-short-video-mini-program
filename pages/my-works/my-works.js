Page({
  data: {
    worksList: []
  },

  onShow() {
    this.loadWorks();
  },

  loadWorks() {
    wx.showLoading({ title: '加载中...', mask: true });
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.openid || '';

    db.collection('video')
      .where({ userId: openid })
      .orderBy('createTime', 'desc')
      .get()
      .then(res => {
        wx.hideLoading();
        this.setData({ worksList: res.data || [] });
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: '加载失败', icon: 'none' });
        console.error(err);
      });
  },

  deleteWork(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个作品吗？',
      confirmColor: '#ff4d4f',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...', mask: true });
          const db = wx.cloud.database();
          db.collection('video').doc(id).remove()
            .then(() => {
              wx.hideLoading();
              wx.showToast({ title: '已删除', icon: 'success' });
              this.loadWorks();
            })
            .catch(err => {
              wx.hideLoading();
              wx.showToast({ title: '删除失败', icon: 'none' });
              console.error(err);
            });
        }
      }
    });
  }
});