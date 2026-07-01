Page({
  data: {
    likeList: []
  },

  onShow() {
    this.loadLikes();
  },

  loadLikes() {
    wx.showLoading({ title: '加载中...', mask: true });
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.openid || '';

    // 先查点赞表，再查视频
    db.collection('like')
      .where({ userId: openid })
      .orderBy('createTime', 'desc')
      .get()
      .then(res => {
        const likeRecords = res.data || [];
        if (likeRecords.length === 0) {
          wx.hideLoading();
          this.setData({ likeList: [] });
          return;
        }
        // 获取视频详情
        const videoIds = likeRecords.map(item => item.videoId);
        db.collection('video')
          .where({ _id: db.command.in(videoIds) })
          .get()
          .then(videoRes => {
            wx.hideLoading();
            this.setData({ likeList: videoRes.data || [] });
          });
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: '加载失败', icon: 'none' });
        console.error(err);
      });
  }
});