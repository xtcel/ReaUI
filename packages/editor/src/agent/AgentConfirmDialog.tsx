import { useEffect, useState } from 'react';
import { Check, ShieldQuestion } from 'lucide-react';
import { Button, Dialog } from '../ui';
import type { AgentConfirmationRequest, AgentConfirmationResponse } from './generation';

export interface AgentConfirmDialogProps {
  request: AgentConfirmationRequest;
  onRespond: (response: AgentConfirmationResponse) => void;
  onDismiss: () => void;
}

/**
 * Codex / Claude Code style modal for structured agent confirmation steps.
 * Dismissing with Esc or the close button keeps the turn paused so the user
 * can inspect the canvas and reopen the dialog; explicit confirm/cancel buttons
 * submit the decision back to the agent turn.
 */
export function AgentConfirmDialog({ request, onRespond, onDismiss }: AgentConfirmDialogProps) {
  const [selectedId, setSelectedId] = useState<string>(() => request.options[0]?.id ?? '');
  const [input, setInput] = useState('');

  useEffect(() => {
    setSelectedId(request.options[0]?.id ?? '');
    setInput('');
  }, [request]);

  useEffect(() => {
    if (!request.options.length) return;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable]')) return;
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < request.options.length && index < 9) {
        event.preventDefault();
        setSelectedId(request.options[index].id);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [request.options]);

  const selectedOption = request.options.find(option => option.id === selectedId) ?? request.options[0];

  function submitConfirm() {
    const trimmed = input.trim();
    onRespond({
      decision: 'confirmed',
      ...(selectedOption ? { selectedOptionId: selectedOption.id, selectedOptionLabel: selectedOption.label } : {}),
      ...(trimmed ? { input: trimmed } : {}),
    });
  }

  function submitCancel() {
    const trimmed = input.trim();
    onRespond({
      decision: 'cancelled',
      ...(trimmed ? { input: trimmed } : {}),
    });
  }

  return (
    <Dialog title={request.title} onClose={onDismiss}>
      <div className="rea-agent-confirm">
        <div className="rea-agent-confirm-lead">
          <ShieldQuestion size={16} className="rea-agent-confirm-icon" aria-hidden="true" />
          <p className="rea-agent-confirm-message">{request.message}</p>
        </div>

        {request.options.length > 0 && (
          <div className="rea-agent-confirm-options" role="radiogroup" aria-label="可选方案">
            {request.options.map((option, index) => {
              const active = option.id === selectedOption?.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`rea-agent-confirm-option ${active ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(option.id)}
                >
                  <span className="rea-agent-confirm-index">{index + 1}</span>
                  <span className="rea-agent-confirm-option-body">
                    <strong>{option.label}</strong>
                    {option.description && <small>{option.description}</small>}
                  </span>
                  {active && <Check size={14} className="rea-agent-confirm-check" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {request.allowInput && (
          <label className="rea-agent-confirm-input">
            <span>补充说明（可选）</span>
            <textarea
              className="rea-input"
              rows={2}
              value={input}
              placeholder="输入额外要求、偏好或原因…"
              onChange={event => setInput(event.currentTarget.value)}
              onKeyDown={event => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault();
                  submitConfirm();
                }
              }}
            />
          </label>
        )}

        <div className="rea-dialog-actions">
          <Button onClick={submitCancel}>{request.cancelLabel}</Button>
          <Button className="rea-agent-confirm-submit" onClick={submitConfirm}>
            {request.confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
