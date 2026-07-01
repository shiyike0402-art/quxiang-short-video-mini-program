Page({
  data: {
    banners: [
      { 
        id: 1, 
        imageUrl: 'https://picsum.photos/800/300?random=10', 
        title: '🎬 校园短视频大赛',
        desc: '记录你的校园生活，赢取大奖！' 
      },
      { 
        id: 2, 
        imageUrl: 'https://picsum.photos/800/300?random=20', 
        title: '🍜 美食探店计划',
        desc: '发现校园周边隐藏的美食' 
      },
      { 
        id: 3, 
        imageUrl: 'https://picsum.photos/800/300?random=30', 
        title: '🌸 春日校园风景',
        desc: '捕捉校园最美的瞬间' 
      }
    ],
    hotLevel: 50,
    categories: [
      { name: '全部', value: '', icon: '🌟' },
      { name: '校园', value: '校园', icon: '🏫' },
      { name: '美食', value: '美食', icon: '🍜' },
      { name: '风景', value: '风景', icon: '🌅' },
      { name: '萌宠', value: '萌宠', icon: '🐱' }
    ],
    activeCat: '',
    activeCatName: '全部',
    catVideoList: [],
    page: 0,
    limit: 6,
    hasMore: true
  },

  onLoad(options) {
    const cat = options.cat || '';
    const catName = this.data.categories.find(item => item.value === cat)?.name || '全部';
    this.setData({ 
      activeCat: cat,
      activeCatName: catName
    });
    this.loadCatVideos(true);
  },

  // 切换分类
  switchCategory(e) {
    const cat = e.currentTarget.dataset.cat;
    const catName = this.data.categories.find(item => item.value === cat)?.name || '全部';
    this.setData({ 
      activeCat: cat,
      activeCatName: catName
    });
    this.loadCatVideos(true);
  },

  // 加载视频
  loadCatVideos(reset) {
    if (reset) {
      this.setData({ page: 0, catVideoList: [], hasMore: true });
    }
    if (!this.data.hasMore) return;

    wx.showLoading({ title: '加载中...', mask: true });
    const db = wx.cloud.database();
    const query = db.collection('video');
    
    let q = query;
    if (this.data.activeCat) {
      q = q.where({ category: this.data.activeCat });
    }
    
    q.orderBy('likeNum', 'desc')
      .skip(this.data.page * this.data.limit)
      .limit(this.data.limit)
      .get()
      .then(res => {
        wx.hideLoading();
        wx.stopPullDownRefresh();
        let list = res.data || [];
        // 按热度筛选
        if (this.data.hotLevel > 0) {
          list = list.filter(item => (item.likeNum || 0) >= this.data.hotLevel);
        }
        if (list.length < this.data.limit) {
          this.setData({ hasMore: false });
        }
        const newList = reset ? list : this.data.catVideoList.concat(list);
        this.setData({
          catVideoList: newList,
          page: this.data.page + 1
        });
        console.log('分类视频加载成功:', newList.length);
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: '加载失败', icon: 'none' });
        console.error(err);
      });
  },

  // 滑块变化
  sliderChange(e) {
    this.setData({ hotLevel: e.detail.value });
    this.loadCatVideos(true);
  },

  // 快速设置热度
  setHotLevel(e) {
    const level = parseInt(e.currentTarget.dataset.level);
    this.setData({ hotLevel: level });
    this.loadCatVideos(true);
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadCatVideos(true);
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadCatVideos(false);
  },

  // 查看更多
  loadMore() {
    this.loadCatVideos(false);
  },

  // 跳转视频详情
  goVideoDetail(e) {
    const videoId = e.currentTarget.dataset.id;
    wx.switchTab({
      url: '/pages/home/home'
    });
    // 可以通过全局变量传递视频ID，在首页定位到对应视频
  }
});