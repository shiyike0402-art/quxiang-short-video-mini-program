Page({
  data: {
    avatarUrl: '',
    nickName: '',
    bio: '',
    gender: '保密'
  },

  onShow() {
    this.loadUserInfo();
  },

  loadUserInfo() {
    const app = getApp();
    const db = wx.cloud.database();
    const openid = app.globalData.openid || '';

    db.collection('user')
      .where({ openid: openid })
      .get()
      .then(res => {
        if (res.data.length > 0) {
          const user = res.data[0];
          this.setData({
            avatarUrl: user.avatarUrl || '',
            nickName: user.nickName || '',
            bio: user.bio || '',
            gender: user.gender || '保密'
          });
        }
      })
      .catch(err => console.error(err));
  },

  changeAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: res => {
        const tempPath = res.tempFilePaths[0];
        this.setData({ avatarUrl: tempPath });
        // 上传到云存储
        wx.showLoading({ title: '上传中...', mask: true });
        const cloudPath = `avatars/${Date.now()}_${Math.random().toString(36).slice(-6)}.jpg`;
        wx.cloud.uploadFile({
          cloudPath: cloudPath,
          filePath: tempPath,
          success: uploadRes => {
            wx.hideLoading();
            this.setData({ avatarUrl: uploadRes.fileID });
            wx.showToast({ title: '头像已更新', icon: 'success' });
          },
          fail: err => {
            wx.hideLoading();
            wx.showToast({ title: '上传失败', icon: 'none' });
          }
        });
      }
    });
  },

  onNickNameInput(e) {
    this.setData({ nickName: e.detail.value });
  },

  onBioInput(e) {
    this.setData({ bio: e.detail.value });
  },

  selectGender(e) {
    const gender = e.currentTarget.dataset.gender;
    this.setData({ gender: gender });
  },

  saveProfile() {
    if (!this.data.nickName.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '保存中...', mask: true });
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.openid || '';

    db.collection('user')
      .where({ openid: openid })
      .get()
      .then(res => {
        if (res.data.length > 0) {
          // 更新
          return db.collection('user')
            .doc(res.data[0]._id)
            .update({
              data: {
                nickName: this.data.nickName,
                bio: this.data.bio,
                gender: this.data.gender,
                avatarUrl: this.data.avatarUrl
              }
            });
        } else {
          // 新增
          return db.collection('user').add({
            data: {
              openid: openid,
              nickName: this.data.nickName,
              bio: this.data.bio,
              gender: this.data.gender,
              avatarUrl: this.data.avatarUrl,
              createTime: new Date()
            }
          });
        }
      })
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: '保存成功', icon: 'success' });
        setTimeout(() => {
          wx.navigateBack();
        }, 1000);
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: '保存失败', icon: 'none' });
        console.error(err);
      });
  }
});