Page({
  data: {
    userInfo: {
      nickName: '未登录',
      avatarUrl: '',
      openid: '',
      vip: false
    },
    videoCount: 0,
    fansCount: 0,
    likeCount: 0,
    worksList: [],
    activeTab: 'works'
  },

  onShow() {
    this.getUserInfo();
    this.loadWorks();
    this.loadFansCount();
  },

  // 获取用户信息
  getUserInfo() {
    const app = getApp();
    const openid = app.globalData.openid || 'temp_' + Date.now();
    this.setData({
      'userInfo.openid': openid
    });
    
    const db = wx.cloud.database();
    db.collection('user')
      .where({ openid: openid })
      .get()
      .then(res => {
        if (res.data.length > 0) {
          const user = res.data[0];
          this.setData({
            'userInfo.nickName': user.nickName || '趣享用户',
            'userInfo.avatarUrl': user.avatarUrl || '',
            'userInfo.vip': user.vip || false
          });
        }
      })
      .catch(err => console.error('获取用户信息失败', err));
  },

  // 加载作品列表 + 统计作品数 + 获赞数
  loadWorks() {
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.openid || '';

    db.collection('video')
      .where({ userId: openid })
      .orderBy('createTime', 'desc')
      .limit(4)
      .get()
      .then(res => {
        const list = res.data || [];
        const totalLikes = list.reduce((sum, item) => sum + (item.likeNum || 0), 0);
        this.setData({
          worksList: list,
          videoCount: list.length,
          likeCount: totalLikes
        });
      })
      .catch(err => console.error('加载作品失败', err));
  },

  // 🔥 加载粉丝数量（从 like 集合统计）
  loadFansCount() {
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.openid || '';

    // 第一步：查出当前用户的所有视频ID
    db.collection('video')
      .where({ userId: openid })
      .field({ _id: true })
      .get()
      .then(videoRes => {
        const videoIds = videoRes.data.map(item => item._id);
        
        if (videoIds.length === 0) {
          console.log('没有作品，粉丝数为0');
          this.setData({ fansCount: 0 });
          return;
        }

        // 第二步：查询 like 表中，这些视频被谁点赞了
        db.collection('like')
          .where({
            videoId: db.command.in(videoIds)
          })
          .get()
          .then(likeRes => {
            // 第三步：去重统计点赞用户ID（即粉丝数）
            const userIdSet = new Set();
            likeRes.data.forEach(item => {
              if (item.userId) {
                userIdSet.add(item.userId);
              }
            });
            const fansCount = userIdSet.size;
            console.log('🔥 粉丝数:', fansCount, '去重用户:', userIdSet);
            this.setData({ fansCount: fansCount });
          })
          .catch(err => {
            console.error('查询点赞记录失败:', err);
            this.setData({ fansCount: 0 });
          });
      })
      .catch(err => {
        console.error('查询视频列表失败:', err);
        this.setData({ fansCount: 0 });
      });
  },

  // 跳转到我的作品
  goToWorks() {
    wx.navigateTo({
      url: '/pages/my-works/my-works'
    });
  },

  // 跳转到我的点赞
  goToLikes() {
    wx.navigateTo({
      url: '/pages/my-likes/my-likes'
    });
  },

  // 跳转到粉丝列表
  goToFans() {
    wx.navigateTo({
      url: '/pages/my-fans/my-fans'
    });
  },

  // 跳转到收藏
  goToFavorites() {
    wx.navigateTo({
      url: '/pages/my-favorites/my-favorites'
    });
  },

  // 编辑资料
  editProfile() {
    wx.navigateTo({
      url: '/pages/edit-profile/edit-profile'
    });
  },

  // 跳转视频详情
  goToVideo(e) {
    const id = e.currentTarget.dataset.id;
    wx.switchTab({
      url: '/pages/home/home'
    });
  },

  // 关于我们
  goToAbout() {
    wx.showModal({
      title: '关于趣享短视频',
      content: '趣享短视频 v1.0.0\n\n校园短视频分享平台\n\n开发：微信小程序课程\n\n© 2026 广东培正学院5044施依珂',
      showCancel: false,
      confirmText: '我知道了'
    });
  }
});