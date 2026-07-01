Page({
  data: {
    videoId: '',
    videoTitle: '',
    commentList: [],
    currentUserId: '',
    commentText: '',
    likeCount: 0,
    shareCount: 0,
    userAvatar: ''
  },

  onLoad(options) {
    console.log('🔴 message页面 onLoad 开始执行', options);
    const app = getApp();
    const videoId = app.globalData.currentVideoId || '';
    this.setData({
      videoId: videoId,
      videoTitle: options.videoTitle || '视频'
    });
    console.log('✅ message页面 onLoad 执行完成, videoId:', videoId);
  },

  onShow() {
    const app = getApp();
    const videoId = app.globalData.currentVideoId || '';
    if (videoId) {
      this.setData({ videoId: videoId });
      this.getCurrentUser();
      this.loadComments();
      app.globalData.currentVideoId = null;
    }
  },

  getCurrentUser() {
    const app = getApp();
    if (app.globalData.openid) {
      this.setData({ currentUserId: app.globalData.openid });
    } else {
      wx.cloud.callFunction({
        name: 'login',
        success: res => {
          const openid = res.result.openid;
          app.globalData.openid = openid;
          this.setData({ currentUserId: openid });
        },
        fail: err => {
          console.error('获取openid失败', err);
          this.setData({ currentUserId: 'temp_' + Date.now() });
        }
      });
    }
  },

  loadComments() {
    if (!this.data.videoId) {
      console.log('videoId为空，不加载评论');
      return;
    }
    wx.showLoading({ title: '加载评论...', mask: true });
    const db = wx.cloud.database();
    db.collection('comment')
      .where({ videoId: this.data.videoId })
      .orderBy('createTime', 'desc')
      .get()
      .then(res => {
        wx.hideLoading();
        wx.stopPullDownRefresh();
        const list = (res.data || []).map(item => ({
          ...item,
          time: this.formatTime(item.createTime),
          likeCount: item.likeCount || 0
        }));
        this.setData({ 
          commentList: list,
          likeCount: list.length * 3 + 5,  // 模拟数据
          shareCount: Math.floor(list.length * 2.5)
        });
        console.log('评论加载成功:', list.length);
      })
      .catch(err => {
        wx.hideLoading();
        console.error('加载评论失败:', err);
        wx.showToast({ title: '加载评论失败', icon: 'none' });
      });
  },

  // 格式化时间
  formatTime(date) {
    if (!date) return '刚刚';
    const d = new Date(date);
    const now = new Date();
    const diff = Math.floor((now - d) / 1000);
    
    if (diff < 60) return '刚刚';
    if (diff < 3600) return Math.floor(diff / 60) + '分钟前';
    if (diff < 86400) return Math.floor(diff / 3600) + '小时前';
    if (diff < 604800) return Math.floor(diff / 86400) + '天前';
    return d.toLocaleDateString('zh-CN');
  },

  submitComment(e) {
    const text = e.detail.value.comment.trim();
    if (!text) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return;
    }
    if (!this.data.videoId) {
      wx.showToast({ title: '视频ID无效', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '发表中...', mask: true });
    const db = wx.cloud.database();
    db.collection('comment').add({
      data: {
        videoId: this.data.videoId,
        userId: this.data.currentUserId || 'anonymous',
        text: text,
        createTime: new Date(),
        likeCount: 0
      }
    }).then(() => {
      wx.hideLoading();
      wx.showToast({ title: '评论成功', icon: 'success' });
      this.setData({ commentText: '' });
      this.loadComments();
    }).catch(err => {
      wx.hideLoading();
      console.error('发表评论失败:', err);
      wx.showToast({ title: '评论失败', icon: 'none' });
    });
  },

  deleteComment(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条评论吗？',
      confirmColor: '#ff4d4f',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...', mask: true });
          const db = wx.cloud.database();
          db.collection('comment').doc(id).remove()
            .then(() => {
              wx.hideLoading();
              wx.showToast({ title: '已删除', icon: 'success' });
              this.loadComments();
            })
            .catch(err => {
              wx.hideLoading();
              console.error('删除失败:', err);
              wx.showToast({ title: '删除失败', icon: 'none' });
            });
        }
      }
    });
  },

  // 点赞评论
  likeComment(e) {
    const id = e.currentTarget.dataset.id;
    wx.vibrateShort({ type: 'light' });
    wx.showToast({ title: '❤️ 已点赞', icon: 'none' });
    // 这里可以添加数据库更新逻辑
  },

  // 回复评论
  replyComment(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '回复功能开发中', icon: 'none' });
  },

  onPullDownRefresh() {
    this.loadComments();
    wx.stopPullDownRefresh();
  },

  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  }
});