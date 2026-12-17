const calendarDays = document.getElementById('calendarDays');
const monthTitle = document.getElementById('monthTitle');
const todayLabel = document.getElementById('todayLabel');
const selectedDateTitle = document.getElementById('selectedDateTitle');
const eventList = document.getElementById('eventList');
const eventCount = document.getElementById('eventCount');
const dayCount = document.getElementById('dayCount');
const dialog = document.getElementById('eventDialog');
const form = document.getElementById('eventForm');

const today = new Date();
today.setHours(0, 0, 0, 0);
let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = new Date(today);
let events = JSON.parse(localStorage.getItem('gildedCalendarEvents') || '[]');

const dateKey = date => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
const prettyDate = date => date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const sameDay = (a, b) => dateKey(a) === dateKey(b);

todayLabel.textContent = today.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

function saveEvents() {
  localStorage.setItem('gildedCalendarEvents', JSON.stringify(events));
}

function renderCalendar() {
  monthTitle.textContent = viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  calendarDays.innerHTML = '';
  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const start = new Date(firstDay);
  start.setDate(1 - firstDay.getDay());

  for (let i = 0; i < 42; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const dayEvents = events.filter(event => event.date === dateKey(date));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'day';
    if (date.getMonth() !== viewDate.getMonth()) button.classList.add('muted');
    if (sameDay(date, today)) button.classList.add('today');
    if (sameDay(date, selectedDate)) button.classList.add('selected');
    button.setAttribute('aria-label', `${prettyDate(date)}${dayEvents.length ? `, ${dayEvents.length} events` : ''}`);
    button.innerHTML = `<span class="day-number">${date.getDate()}</span>`;
    if (dayEvents.length) {
      const dots = document.createElement('span');
      dots.className = 'day-dots';
      for (let j = 0; j < Math.min(dayEvents.length, 4); j++) {
        dots.appendChild(document.createElement('i'));
      }
      button.appendChild(dots);
    }
    button.addEventListener('click', () => {
      selectedDate = new Date(date);
      if (date.getMonth() !== viewDate.getMonth()) viewDate = new Date(date.getFullYear(), date.getMonth(), 1);
      renderCalendar();
      renderEvents();
    });
    calendarDays.appendChild(button);
  }

  const monthEvents = events.filter(event => {
    const d = new Date(`${event.date}T00:00:00`);
    return d.getFullYear() === viewDate.getFullYear() && d.getMonth() === viewDate.getMonth();
  }).length;
  eventCount.textContent = `${monthEvents} ${monthEvents === 1 ? 'event' : 'events'} this month`;
}

let showAllEvents = false;
let editingEventId = null;

function renderEvents() {
  selectedDateTitle.textContent = showAllEvents ? 'All your events' : prettyDate(selectedDate);
  const searchTerm = document.getElementById('searchEvents').value.trim().toLowerCase();
  let visibleEvents = events.filter(event => {
    const matchesDate = showAllEvents || event.date === dateKey(selectedDate);
    const matchesSearch = !searchTerm ||
      event.name.toLowerCase().includes(searchTerm) ||
      (event.note || '').toLowerCase().includes(searchTerm) ||
      (event.category || 'Personal').toLowerCase().includes(searchTerm);
    return matchesDate && matchesSearch;
  }).sort((a, b) => (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99')));

  dayCount.textContent = `${visibleEvents.length} ${visibleEvents.length === 1 ? 'EVENT' : 'EVENTS'}`;
  eventList.innerHTML = '';

  if (!visibleEvents.length) {
    eventList.innerHTML = `<div class="empty-state"><span class="empty-icon">✦</span><p>${searchTerm ? 'No matching events.' : 'Your day is wide open.'}</p><small>${searchTerm ? 'Try another search term.' : 'Add an event to make a plan.'}</small></div>`;
    return;
  }

  visibleEvents.forEach(event => {
    const item = document.createElement('div');
    item.className = 'event-item';
    const time = document.createElement('span');
    time.className = 'event-time';
    time.textContent = event.time ? formatTime(event.time) : 'Any time';

    const copy = document.createElement('div');
    copy.className = 'event-copy';
    const name = document.createElement('strong');
    name.textContent = event.name;
    copy.appendChild(name);

    const category = document.createElement('span');
    category.className = 'event-category';
    category.textContent = event.category || 'Personal';
    copy.appendChild(category);

    if (showAllEvents) {
      const dateLabel = document.createElement('small');
      dateLabel.className = 'event-date-label';
      dateLabel.textContent = new Date(`${event.date}T00:00:00`).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'});
      copy.appendChild(dateLabel);
    }
    if (event.note) {
      const note = document.createElement('small');
      note.textContent = event.note;
      copy.appendChild(note);
    }

    const actions = document.createElement('div');
    actions.className = 'event-actions';
    const edit = document.createElement('button');
    edit.className = 'edit-event';
    edit.type = 'button';
    edit.textContent = 'Edit';
    edit.addEventListener('click', () => editEvent(event));
    const remove = document.createElement('button');
    remove.className = 'delete-event';
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${event.name}`);
    remove.addEventListener('click', () => {
      events = events.filter(item => item.id !== event.id);
      saveEvents();
      renderCalendar();
      renderEvents();
    });
    actions.append(edit, remove);
    item.append(time, copy, actions);
    eventList.appendChild(item);
  });
}

function editEvent(event) {
  editingEventId = event.id;
  document.getElementById('dialogTitle').textContent = 'Edit event';
  document.getElementById('eventName').value = event.name;
  document.getElementById('eventDate').value = event.date;
  document.getElementById('eventTime').value = event.time || '';
  document.getElementById('eventCategory').value = event.category || 'Personal';
  document.getElementById('eventNote').value = event.note || '';
  dialog.showModal();
}

function formatTime(value) {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function openDialog() {
  editingEventId = null;
  form.reset();
  document.getElementById('dialogTitle').textContent = 'New event';
  document.getElementById('eventDate').value = dateKey(selectedDate);
  document.getElementById('eventCategory').value = 'Personal';
  dialog.showModal();
  document.getElementById('eventName').focus();
}

document.getElementById('prevMonth').addEventListener('click', () => {
  viewDate.setMonth(viewDate.getMonth() - 1);
  renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', () => {
  viewDate.setMonth(viewDate.getMonth() + 1);
  renderCalendar();
});
document.getElementById('todayButton').addEventListener('click', () => {
  viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedDate = new Date(today);
  renderCalendar();
  renderEvents();
});
document.getElementById('addEventButton').addEventListener('click', openDialog);
document.getElementById('closeDialog').addEventListener('click', () => dialog.close());
document.getElementById('cancelDialog').addEventListener('click', () => dialog.close());

form.addEventListener('submit', event => {
  event.preventDefault();
  const name = document.getElementById('eventName').value.trim();
  const date = document.getElementById('eventDate').value;
  const time = document.getElementById('eventTime').value;
  const note = document.getElementById('eventNote').value.trim();
  if (!name || !date) return;

  const category = document.getElementById('eventCategory').value;
  if (editingEventId) {
    events = events.map(item => item.id === editingEventId
      ? { ...item, name, date, time, note, category } : item);
  } else {
    events.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name, date, time, note, category });
  }
  editingEventId = null;
  saveEvents();
  selectedDate = new Date(`${date}T00:00:00`);
  viewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  showAllEvents = false;
  document.getElementById('showDayButton').classList.add('active');
  document.getElementById('showAllButton').classList.remove('active');
  dialog.close();
  renderCalendar();
  renderEvents();
});

document.getElementById('searchEvents').addEventListener('input', renderEvents);
document.getElementById('showDayButton').addEventListener('click', () => {
  showAllEvents = false;
  document.getElementById('showDayButton').classList.add('active');
  document.getElementById('showAllButton').classList.remove('active');
  renderEvents();
});
document.getElementById('showAllButton').addEventListener('click', () => {
  showAllEvents = true;
  document.getElementById('showAllButton').classList.add('active');
  document.getElementById('showDayButton').classList.remove('active');
  renderEvents();
});
document.getElementById('exportButton').addEventListener('click', () => {
  const pad = value => String(value).padStart(2, '0');
  const stamp = date => `${date.getFullYear()}${pad(date.getMonth()+1)}${pad(date.getDate())}`;
  const escapeICS = value => String(value || '').replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gilded Calendar//EN'];
  events.forEach(event => {
    const day = event.date.replaceAll('-', '');
    const startTime = event.time ? event.time.replace(':', '') + '00' : '090000';
    const endDate = event.time ? new Date(`${event.date}T${event.time}:00`) : new Date(`${event.date}T09:00:00`);
    endDate.setMinutes(endDate.getMinutes() + 60);
    const endTime = `${pad(endDate.getHours())}${pad(endDate.getMinutes())}00`;
    lines.push('BEGIN:VEVENT', `UID:${event.id}@gilded-calendar`, `DTSTAMP:${stamp(new Date())}T000000Z`,
      `DTSTART:${day}T${startTime}`, `DTEND:${stamp(endDate)}T${endTime}`,
      `SUMMARY:${escapeICS(event.name)}`, `DESCRIPTION:${escapeICS(event.note || '')}`,
      'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\\r\\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = 'gilded-calendar.ics'; link.click();
  URL.revokeObjectURL(url);
});

renderCalendar();
renderEvents();
