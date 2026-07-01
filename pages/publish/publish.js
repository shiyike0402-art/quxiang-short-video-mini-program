Page({
  data: {
    categories: [
      { name: '校园', icon: '🏫' },
      { name: '美食', icon: '🍜' },
      { name: '风景', icon: '🌅' },
      { name: '萌宠', icon: '🐱' },
      { name: '其他', icon: '📂' }
    ],
    selectedCategory: '请选择分类',
    selectedCategoryIcon: '📂',
    selectedValue: '',
    videoTempPath: null,
    coverTempPath: null,
    submitting: false,
    titleCount: 0,
    contentCount: 0,
    tagList: [],
    tagInputValue: ''
  },

  // 选择视频
  chooseVideo() {
    wx.chooseVideo({
      sourceType: ['album', 'camera'],
      maxDuration: 30,
      camera: 'back',
      success: res => {
        this.setData({ videoTempPath: res.tempFilePath });
        wx.showToast({ title: '视频已选择', icon: 'success' });
      },
      fail: err => {
        console.error('选择视频失败', err);
      }
    });
  },

  // 选择封面
  chooseCover() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: res => {
        this.setData({ coverTempPath: res.tempFilePaths[0] });
        wx.showToast({ title: '封面已选择', icon: 'success' });
      },
      fail: err => {
        console.error('选择封面失败', err);
      }
    });
  },

  // 分类选择
  pickerChange(e) {
    const index = e.detail.value;
    const item = this.data.categories[index];
    this.setData({
      selectedCategory: item.name,
      selectedCategoryIcon: item.icon,
      selectedValue: item.name
    });
  },

  // 标题输入计数
  onTitleInput(e) {
    this.setData({ titleCount: e.detail.value.length });
  },

  // 简介输入计数
  onContentInput(e) {
    this.setData({ contentCount: e.detail.value.length });
  },

  // 添加标签
  addTag(e) {
    const text = e.detail.value.trim();
    if (!text) return;
    if (this.data.tagList.length >= 3) {
      wx.showToast({ title: '最多添加3个标签', icon: 'none' });
      return;
    }
    if (this.data.tagList.includes(text)) {
      wx.showToast({ title: '标签已存在', icon: 'none' });
      return;
    }
    this.setData({
      tagList: [...this.data.tagList, text],
      tagInputValue: ''
    });
  },

  // 删除标签
  removeTag(e) {
    const index = e.currentTarget.dataset.index;
    const list = this.data.tagList;
    list.splice(index, 1);
    this.setData({ tagList: list });
  },

  // 标签输入
  onTagInput(e) {
    this.setData({ tagInputValue: e.detail.value });
  },

  // 提交表单
  submitForm(e) {
    const formData = e.detail.value;
    console.log('表单数据:', formData);

    if (!this.data.videoTempPath) {
      wx.showToast({ title: '请选择视频', icon: 'none' });
      return;
    }
    if (!formData.title) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return;
    }
    if (!formData.category) {
      wx.showToast({ title: '请选择分类', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    wx.showLoading({ title: '上传中...', mask: true });

    // 1. 上传视频到云存储
    const cloudPath = `videos/${Date.now()}_${Math.random().toString(36).slice(-6)}.mp4`;
    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: this.data.videoTempPath,
      success: videoRes => {
        const videoUrl = videoRes.fileID;
        // 2. 上传封面（如果有）
        if (this.data.coverTempPath) {
          const coverPath = `covers/${Date.now()}_${Math.random().toString(36).slice(-6)}.jpg`;
          wx.cloud.uploadFile({
            cloudPath: coverPath,
            filePath: this.data.coverTempPath,
            success: coverRes => {
              this.saveVideoToDB(videoUrl, coverRes.fileID, formData);
            },
            fail: () => {
              this.saveVideoToDB(videoUrl, '', formData);
            }
          });
        } else {
          this.saveVideoToDB(videoUrl, '', formData);
        }
      },
      fail: err => {
        wx.hideLoading();
        this.setData({ submitting: false });
        wx.showToast({ title: '上传视频失败', icon: 'none' });
        console.error('上传视频失败:', err);
      }
    });
  },

// 保存数据到云数据库
saveVideoToDB(videoUrl, coverUrl, formData) {
  const db = wx.cloud.database();
  const app = getApp();
  const tags = this.data.tagList || [];

  // 🔥 确保 userId 正确获取
  const userId = app.globalData.openid || 'anonymous';
  console.log('🔥 保存视频，userId:', userId);

  db.collection('video').add({
    data: {
      userId: userId,  // 🔥 关键：必须保存 userId
      title: formData.title || '无标题',
      content: formData.content || '',
      category: formData.category || '其他',
      videoUrl: videoUrl,
      coverUrl: coverUrl,
      likeNum: 0,
      tags: tags,
      createTime: new Date()
    }
  }).then(() => {
    wx.hideLoading();
    wx.showModal({
      title: '🎉 发布成功',
      content: '你的视频已发布，将在首页展示！',
      showCancel: false,
      success: () => {
        this.setData({
          videoTempPath: null,
          coverTempPath: null,
          titleCount: 0,
          contentCount: 0,
          tagList: [],
          tagInputValue: '',
          selectedCategory: '请选择分类',
          selectedValue: ''
        });
        wx.switchTab({
          url: '/pages/home/home'
        });
      }
    });
  }).catch(err => {
    wx.hideLoading();
    wx.showToast({ title: '保存数据失败', icon: 'none' });
    console.error('保存数据失败:', err);
  }).finally(() => {
    this.setData({ submitting: false });
  });
}
});