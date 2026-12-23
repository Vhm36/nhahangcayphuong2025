const id = new URLSearchParams(location.search).get('id');
fetch('/api/rooms').then(r => r.json()).then(rooms => {
  const room = rooms.find(r => r.id === id);
  if (!room) throw Error();
  document.querySelector('#room-name').textContent = room.name;
  document.querySelector('#room-description').textContent = room.description + ' · Tối đa ' + room.capacity + ' khách';
  document.querySelector('#room-price').textContent = new Intl.NumberFormat('vi-VN', { style:'currency', currency:'VND' }).format(room.price) + ' / đêm';
  document.querySelector('#book-room').href = '/rooms?book=' + encodeURIComponent(room.id);
  const art = document.querySelector('#main-art');
  art.className = 'room-art art-' + room.art;
  if (room.photo) {
    const photo = new Image();
    photo.onload = () => { art.style.backgroundImage = 'url("' + room.photo + '")'; art.classList.add('loaded-photo'); };
    photo.src = room.photo;
  }
}).catch(() => { document.querySelector('#room-name').textContent = 'Không tìm thấy phòng.'; });
