import { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAuth } from '../../context/AuthContext';
import { useCrmStore } from '../../store/crmStore';
import {
  clientLeadEmail,
  clientWorkType,
  fromLocalInput,
  listTrainingTeam,
  sessionTitleForType,
  toLocalInput,
} from '../../utils/constants';
import Modal from '../shared/Modal';
import ScheduleDateTimeFields from '../sales/ScheduleDateTimeFields';
import LeadEmailField from './LeadEmailField';
import TrainerSelect from './TrainerSelect';
import WorkTypeSelect from './WorkTypeSelect';

const emptySlot = (type, clientName) => ({
  title: sessionTitleForType(type, clientName),
  sessionType: type,
  start: toLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()),
  end: toLocalInput(new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString()),
});

export default function ScheduleSessionModal({ client, onClose }) {
  const { user } = useAuth();
  const { scheduleSessions, clients, leads, sessions, users } = useCrmStore(
    useShallow((state) => ({
      scheduleSessions: state.scheduleSessions,
      clients: state.clients,
      leads: state.leads,
      sessions: state.sessions,
      users: state.users,
    }))
  );
  const team = useMemo(
    () =>
      listTrainingTeam({
        clients,
        sessions,
        users,
        extra: [client.Assigned_Trainer, user?.email],
        currentEmail: user?.email,
      }),
    [clients, sessions, users, client.Assigned_Trainer, user?.email]
  );
  const [trainerEmail, setTrainerEmail] = useState(user?.email || team[0]?.email || '');
  const [workType, setWorkType] = useState(clientWorkType(client));
  const [slots, setSlots] = useState([emptySlot(clientWorkType(client), client.Client_Name)]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const liveClient = clients.find((item) => item.Client_ID === client.Client_ID) || client;
  const inviteEmail = clientLeadEmail(liveClient, leads);

  const updateSlot = (index, key, value) => {
    setSlots((prev) => prev.map((slot, i) => (i === index ? { ...slot, [key]: value } : slot)));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!trainerEmail.trim()) {
      setError('Trainer email is required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await scheduleSessions({
        client: liveClient,
        trainerEmail: trainerEmail.trim(),
        workType,
        sessions: slots.map((slot) => ({
          title: slot.title || sessionTitleForType(slot.sessionType || workType, client.Client_Name),
          start: fromLocalInput(slot.start),
          end: fromLocalInput(slot.end),
          sessionType: slot.sessionType || workType,
        })),
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Schedule session · ${client.Client_Name}`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        {error ? <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p> : null}
        <TrainerSelect
          value={trainerEmail}
          onChange={setTrainerEmail}
          team={team}
          currentEmail={user?.email}
          required
        />
        <div>
          <p className="mb-1 text-sm">Session type</p>
          <WorkTypeSelect
            value={workType}
            onChange={(next) => {
              setWorkType(next);
              setSlots((prev) =>
                prev.map((slot) => ({
                  ...slot,
                  sessionType: next,
                  title:
                    !slot.title || slot.title.startsWith('Training') || slot.title.startsWith('Doubt clarification')
                      ? sessionTitleForType(next, client.Client_Name)
                      : slot.title,
                }))
              );
            }}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className="truncate">{inviteEmail ? `Invite: ${inviteEmail}` : 'No email on file'}</span>
          <LeadEmailField client={liveClient} compact />
        </div>

        {slots.map((slot, index) => (
          <div key={index} className="rounded border border-slate-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium">Session {index + 1}</p>
              {slots.length > 1 ? (
                <button
                  type="button"
                  className="text-xs text-rose-600"
                  onClick={() => setSlots((prev) => prev.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              ) : null}
            </div>
            <label className="block text-sm">
              Title
              <input
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={slot.title}
                onChange={(e) => updateSlot(index, 'title', e.target.value)}
              />
            </label>
            <div className="mt-2 space-y-3">
              <ScheduleDateTimeFields
                required
                value={slot.start}
                onChange={(next) => updateSlot(index, 'start', next)}
                dateLabel="Start date"
                timeLabel="Start time"
              />
              <ScheduleDateTimeFields
                required
                value={slot.end}
                onChange={(next) => updateSlot(index, 'end', next)}
                dateLabel="End date"
                timeLabel="End time"
              />
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setSlots((prev) => [...prev, emptySlot(workType, client.Client_Name)])}
          className="rounded border border-slate-300 px-3 py-2 text-sm"
        >
          Add another session
        </button>

        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white">
            {busy ? 'Creating calendar events…' : 'Schedule session'}
          </button>
          <button type="button" onClick={onClose} className="rounded border border-slate-300 px-4 py-2">
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
