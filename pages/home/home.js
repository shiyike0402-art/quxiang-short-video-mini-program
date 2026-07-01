Page({
  data: {
    videoList: [],
    currentIndex: 0,
    page: 0,
    limit: 3,
    hasMore: true,
    isLiking: false
  },

  onLoad() {
    this.loadVideos(true);
  },

  // 加载视频（重置或追加）
  loadVideos(reset = false) {
    if (reset) {
      this.setData({ page: 0, videoList: [], hasMore: true });
    }
    if (!this.data.hasMore) return;

    wx.showLoading({ title: '加载中...', mask: true });
    const db = wx.cloud.database();
    const skip = this.data.page * this.data.limit;

    db.collection('video')
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(this.data.limit)
      .get()
      .then(res => {
        wx.hideLoading();
        wx.stopPullDownRefresh();
        const newList = (res.data || []).map(item => ({
          ...item,
          isLiked: false,
          commentCount: 0
        }));
        if (newList.length < this.data.limit) {
          this.setData({ hasMore: false });
        }
        const list = reset ? newList : this.data.videoList.concat(newList);
        this.setData({
          videoList: list,
          page: this.data.page + 1
        });
        // 加载完后检查点赞状态
        this.checkLikeStatus();
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: '加载失败', icon: 'none' });
        console.error(err);
      })
  },

  // 检查当前用户对每个视频的点赞状态
  checkLikeStatus() {
    const app = getApp();
    const openid = app.globalData.openid || 'anonymous';
    if (this.data.videoList.length === 0) return;

    const db = wx.cloud.database();
    const videoIds = this.data.videoList.map(item => item._id);
    
    db.collection('like')
      .where({
        userId: openid,
        videoId: db.command.in(videoIds)
      })
      .get()
      .then(res => {
        const likedIds = new Set(res.data.map(item => item.videoId));
        const updatedList = this.data.videoList.map(item => ({
          ...item,
          isLiked: likedIds.has(item._id)
        }));
        this.setData({ videoList: updatedList });
      })
      .catch(err => {
        console.error('检查点赞状态失败', err);
      });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadVideos(true);
  },

  // 上拉触底
  onReachBottom() {
    this.loadVideos(false);
  },

  // swiper滑动事件
  swiperChange(e) {
    const index = e.detail.current;
    this.setData({ currentIndex: index });
  },

  // 搜索
  onSearch() {
    wx.navigateTo({
      url: '/pages/category/category'
    });
  },

  // 视频播放事件
  onVideoPlay(e) {
    console.log('视频播放', e);
  },

  onVideoPause(e) {
    console.log('视频暂停');
  },

  onVideoError(e) {
    console.error('视频加载错误', e);
    wx.showToast({ title: '视频加载失败', icon: 'none' });
  },

  // 🔥 点赞/取消点赞（完整版）
  toggleLike(e) {
    const videoId = e.currentTarget.dataset.id;
    console.log('点击点赞按钮', videoId);
    
    const index = this.data.videoList.findIndex(item => item._id === videoId);
    if (index === -1) {
      console.log('未找到视频');
      return;
    }

    const video = this.data.videoList[index];
    const isLiked = video.isLiked || false;
    const currentLikeNum = video.likeNum || 0;
    const newLikeNum = isLiked ? currentLikeNum - 1 : currentLikeNum + 1;

    // 先更新界面
    this.setData({
      [`videoList[${index}].likeNum`]: newLikeNum,
      [`videoList[${index}].isLiked`]: !isLiked
    });

    wx.vibrateShort({ type: 'medium' });

    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.openid || 'anonymous';

    // 🔥 关键：如果点赞，记录到 like 集合
    if (!isLiked) {
      // 点赞：添加 like 记录
      db.collection('like').add({
        data: {
          userId: openid,
          videoId: videoId,
          createTime: new Date()
        }
      }).then(() => {
        console.log('✅ 点赞记录已保存');
      }).catch(err => {
        console.error('❌ 保存点赞记录失败', err);
      });
    } else {
      // 取消点赞：删除 like 记录
      db.collection('like')
        .where({
          userId: openid,
          videoId: videoId
        })
        .get()
        .then(res => {
          if (res.data.length > 0) {
            db.collection('like').doc(res.data[0]._id).remove()
              .then(() => {
                console.log('✅ 取消点赞记录已删除');
              })
              .catch(err => {
                console.error('❌ 删除点赞记录失败', err);
              });
          }
        });
    }

    // 更新视频的点赞数
    db.collection('video').doc(videoId).update({
      data: {
        likeNum: newLikeNum
      }
    }).then(() => {
      wx.showToast({ title: isLiked ? '已取消' : '点赞成功', icon: 'none' });
      console.log('✅ 数据库更新成功，当前点赞数:', newLikeNum);
    }).catch(err => {
      console.error('❌ 数据库更新失败:', err);
      this.setData({
        [`videoList[${index}].likeNum`]: currentLikeNum,
        [`videoList[${index}].isLiked`]: isLiked
      });
      wx.showToast({ title: '操作失败', icon: 'none' });
    });
  },

  // 跳转评论页
  goComment(e) {
    console.log('🔥🔥🔥 goComment 被点击了！', e);
    const videoId = e.currentTarget.dataset.id;
    console.log('跳转评论页，视频ID:', videoId);
    
    const app = getApp();
    app.globalData.currentVideoId = videoId;
    
    wx.switchTab({
      url: '/pages/message/message'
    });
  },

  // 跳转个人主页
  goProfile(e) {
    const userId = e.currentTarget.dataset.userid;
    wx.navigateTo({
      url: `/pages/profile/profile?userId=${userId}`
    });
  },

  // 分享
  shareVideo(e) {
    wx.showModal({
      title: '分享',
      content: '点击右上角“...”分享给好友',
      showCancel: false
    });
  },

  onShareAppMessage() {
    return {
      title: '趣享短视频 - 发现校园精彩',
      path: '/pages/home/home',
      imageUrl: '/images/share_cover.png'
    };
  }
});