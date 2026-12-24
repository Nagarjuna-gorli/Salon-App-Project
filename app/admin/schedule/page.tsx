"use client";

import { useEffect, useState } from "react";
import { getSchedule, saveSchedule } from "../../../lib/store";
import type { Schedule } from "../../../lib/types";
import { Button, Card, Input, Toast } from "../../../components/ui";

export default function SchedulePage() {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [holiday, setHoliday] = useState("");
  const [toast, setToast] = useState("");
  useEffect(() => {
    // Load persisted schedule data from browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSchedule(getSchedule());
  }, []);
  const save = () => {
    saveSchedule(schedule);
    setToast("Schedule saved.");
  };
  if (!schedule)
    return <div className="text-sm text-[#81766d]">Loading schedule...</div>;
  return (
    <>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
          Availability
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold">
          Schedule settings
        </h1>
      </div>
      <Card className="mt-6 p-6">
        <h2 className="font-serif text-xl font-bold">Working hours</h2>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Input
            label="Opening time"
            type="time"
            value={schedule.workingHours.start}
            onChange={(e) =>
              setSchedule({
                ...schedule,
                workingHours: {
                  ...schedule.workingHours,
                  start: e.target.value,
                },
              })
            }
          />
          <Input
            label="Closing time"
            type="time"
            value={schedule.workingHours.end}
            onChange={(e) =>
              setSchedule({
                ...schedule,
                workingHours: { ...schedule.workingHours, end: e.target.value },
              })
            }
          />
        </div>
        <h2 className="mt-7 font-serif text-xl font-bold">Break</h2>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Input
            label="Break starts"
            type="time"
            value={schedule.break.start}
            onChange={(e) =>
              setSchedule({
                ...schedule,
                break: { ...schedule.break, start: e.target.value },
              })
            }
          />
          <Input
            label="Break ends"
            type="time"
            value={schedule.break.end}
            onChange={(e) =>
              setSchedule({
                ...schedule,
                break: { ...schedule.break, end: e.target.value },
              })
            }
          />
        </div>
        <div className="mt-7 max-w-xs">
          <label className="block text-sm font-semibold">
            Slot length
            <select
              value={schedule.slotLength}
              onChange={(e) =>
                setSchedule({ ...schedule, slotLength: Number(e.target.value) })
              }
              className="mt-2 h-11 w-full rounded-xl border border-[#ddd2c5] bg-white px-3"
            >
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </label>
        </div>
      </Card>
      <Card className="mt-5 p-6">
        <h2 className="font-serif text-xl font-bold">Holidays</h2>
        <p className="mt-1 text-sm text-[#81766d]">
          Full days when bookings are blocked
        </p>
        <div className="mt-4 flex items-end gap-3">
          <Input
            label="Add holiday"
            type="date"
            value={holiday}
            onChange={(e) => setHoliday(e.target.value)}
            className="w-56"
          />
          <Button
            variant="secondary"
            onClick={() => {
              if (holiday && !schedule.holidays.includes(holiday)) {
                setSchedule({
                  ...schedule,
                  holidays: [...schedule.holidays, holiday],
                });
                setHoliday("");
              }
            }}
          >
            Add
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {schedule.holidays.map((date) => (
            <span
              key={date}
              className="flex items-center gap-2 rounded-full bg-[#f4eee7] px-3 py-2 text-sm"
            >
              {date}
              <button
                onClick={() =>
                  setSchedule({
                    ...schedule,
                    holidays: schedule.holidays.filter(
                      (item) => item !== date,
                    ),
                  })
                }
                aria-label={`Remove ${date}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </Card>
      <Button className="mt-5" onClick={save}>
        Save settings
      </Button>
      <Toast message={toast} />
    </>
  );
}
