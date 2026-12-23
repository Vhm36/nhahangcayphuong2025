const homeList = document.querySelector('#home-rooms');
fetch('/api/rooms').then(r => r.json()).then(rooms => {
  for (const room of rooms) {
    const card = document.createElement('article'); card.className = 'home-room';
    const art = document.createElement('div'); art.className = 'room-art art-' + room.art;
    art.setAttribute('role','img'); art.setAttribute('aria-label','Minh họa ' + room.name);
    if (room.photo) {
      const img = new Image();
      img.onload = () => { art.style.backgroundImage = 'url("' + room.photo + '")'; art.classList.add('loaded-photo'); };
      img.src = room.photo;
    }
    const body = document.createElement('div'); body.className = 'home-room-body';
    const title = document.createElement('div'); title.className = 'home-room-title';
    const name = document.createElement('strong'); name.textContent = room.name;
    const price = document.createElement('b'); price.textContent = new Intl.NumberFormat('vi-VN').format(room.price) + 'đ/đêm';
    title.append(name, price);
    const desc = document.createElement('p'); desc.textContent = room.description;
    const meta = document.createElement('p'); meta.textContent = 'Wifi · Máy lạnh · Tối đa ' + room.capacity + ' khách';
    const link = document.createElement('a'); link.className = 'add'; link.href = '/room?id=' + encodeURIComponent(room.id); link.textContent = 'Xem chi tiết';
    body.append(title, desc, meta, link); card.append(art, body); homeList.append(card);
  }
}).catch(() => { homeList.textContent = 'Không tải được danh sách phòng.'; });
