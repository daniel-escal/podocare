import type { DatesSetArg, EventDropArg, EventInput } from '@fullcalendar/core';
import esLocale from '@fullcalendar/core/locales/es';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { toWall } from '../lib/time';
import { EventContent } from './EventContent';
import './calendar.css';

export const VIEWS = ['timeGridDay', 'timeGridWeek', 'dayGridMonth'] as const;

export function CalendarView({
  tz,
  events,
  initialView,
  initialDate,
  slotMin,
  slotMax,
  editable,
  onDates,
  onDateClick,
  onOpen,
  onDrop,
}: {
  tz: string;
  events: EventInput[];
  initialView: string;
  initialDate?: string;
  slotMin: string;
  slotMax: string;
  editable: boolean;
  onDates: (arg: DatesSetArg) => void;
  onDateClick?: (arg: DateClickArg) => void;
  onOpen: (appointmentId: string) => void;
  onDrop: (arg: EventDropArg) => void;
}) {
  return (
    <div className="agenda rounded-lg border bg-card p-2 sm:p-3">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        locale={esLocale}
        firstDay={1}
        timeZone="UTC"
        now={() => `${toWall(new Date(), tz)}Z`}
        nowIndicator
        initialView={initialView}
        initialDate={initialDate}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: VIEWS.join(',') }}
        height="auto"
        allDaySlot={false}
        slotMinTime={slotMin}
        slotMaxTime={slotMax}
        slotDuration="00:15:00"
        slotLabelInterval="01:00"
        slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }}
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }}
        eventDisplay="block"
        eventInteractive
        dayMaxEvents={4}
        slotEventOverlap={false}
        events={events}
        eventContent={EventContent}
        editable={editable}
        eventDurationEditable={false}
        datesSet={onDates}
        dateClick={onDateClick}
        eventClick={(arg) => arg.event.extendedProps.appointment && onOpen(arg.event.id)}
        eventDrop={onDrop}
      />
    </div>
  );
}
