import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Columns2, Eye, EyeOff, GripVertical, Rows3, Save, X } from 'lucide-react';
import {
  BUILDER_CARDS,
  builderCardHorizontalCols,
  builderCardMaxHorizontalCols,
  builderCardMinHorizontalWidth,
  builderCardSupportsHorizontal,
  builderCardWidth,
  builderResourceOpen,
  type BuilderCardId,
  type BuilderCardWidth,
  type OverviewBuilderLayout,
  type TradingVaultEntryType,
} from '../data/tradingVaultData';

const WIDTH_OPTIONS_WITH_HALF: readonly BuilderCardWidth[] = [1, 1.5, 2, 2.5, 3, 4];
const WIDTH_OPTIONS_AI_MCP: readonly BuilderCardWidth[] = [1, 1.5, 2, 3, 4];
const WIDTH_LABELS: Record<BuilderCardWidth, string> = {
  1: 'Un quarto di riga',
  1.5: 'Tre ottavi di riga',
  2: 'Metà riga',
  2.5: 'Cinque ottavi di riga',
  3: 'Tre quarti di riga',
  4: 'Riga intera',
};

const widthOptionsForCard = (id: BuilderCardId): readonly BuilderCardWidth[] => {
  if (id === 'ai-mcp') return WIDTH_OPTIONS_AI_MCP;
  return WIDTH_OPTIONS_WITH_HALF;
};

const isCardVisibleInScope = (id: BuilderCardId, scope: string, _entryType: TradingVaultEntryType) => {
  if (id === 'ai-mcp') return scope === 'overview';
  return true;
};

interface InlineBuilderCardProps {
  scope: string;
  scopeLabel: string;
  entryType: TradingVaultEntryType;
  draft: OverviewBuilderLayout;
  saving: boolean;
  error: string;
  onChange: (updater: (prev: OverviewBuilderLayout) => OverviewBuilderLayout) => void;
  onSave: () => void;
  onClose: () => void;
}

export const InlineBuilderCard: React.FC<InlineBuilderCardProps> = ({
  scope,
  scopeLabel,
  entryType,
  draft,
  saving,
  error,
  onChange,
  onSave,
  onClose,
}) => {
  const [dragged, setDragged] = useState<BuilderCardId | null>(null);
  const cardsForScope = draft.cards.filter((id) => isCardVisibleInScope(id, scope, entryType));

  const move = (id: BuilderCardId, to: number) => {
    onChange((prev) => {
      const visible = prev.cards.filter((card) => card !== id && isCardVisibleInScope(card, scope, entryType));
      const excluded = prev.cards.filter((card) => !isCardVisibleInScope(card, scope, entryType));
      visible.splice(Math.max(0, Math.min(to, visible.length)), 0, id);
      return { ...prev, cards: [...visible, ...excluded] };
    });
  };

  return (
    <aside className="tvw-inline-builder-popover orb-builder-controls" aria-label={`Builder layout · ${scopeLabel}`}>
      <div className="tvw-inline-builder-top">
        <span className="tvw-inline-builder-scope">{scopeLabel}</span>
        <button type="button" className="tvw-inline-builder-close" onClick={onClose} aria-label="Chiudi Builder">
          <X size={15} />
        </button>
      </div>

      <div className="orb-builder-control-head">
        <h2>Card e ordine</h2>
        <span>1 = ¼ · 1.5 = ⅜ · 2 = ½ · 2.5 = ⅝ · 3 = ¾ · 4 = intera</span>
      </div>

      <div className="orb-builder-list">
        {cardsForScope.map((id, index) => (
          <React.Fragment key={id}>
            <div
              className={`orb-builder-list-row ${draft.hidden.includes(id) ? 'is-hidden' : ''}`}
              draggable
              onDragStart={() => setDragged(id)}
              onDragEnd={() => setDragged(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (dragged) move(dragged, index);
                setDragged(null);
              }}
            >
              <GripVertical size={16} />
              <strong>{BUILDER_CARDS.find((card) => card.id === id)?.label}</strong>
              <button type="button" aria-label={`Sposta ${id} su`} disabled={index === 0} onClick={() => move(id, index - 1)}>
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                aria-label={`Sposta ${id} giù`}
                disabled={index === cardsForScope.length - 1}
                onClick={() => move(id, index + 1)}
              >
                <ArrowDown size={15} />
              </button>
              <div className="orb-builder-widths" role="group" aria-label={`Larghezza ${BUILDER_CARDS.find((card) => card.id === id)?.label}`}>
                {widthOptionsForCard(id).map((width) => (
                  <button
                    key={width}
                    type="button"
                    title={WIDTH_LABELS[width]}
                    aria-label={`${id}: larghezza ${width}`}
                    aria-pressed={builderCardWidth(draft, id) === width}
                    className={builderCardWidth(draft, id) === width ? 'is-active' : ''}
                    onClick={() =>
                      onChange((prev) => {
                        const maxCols = builderCardMaxHorizontalCols(id, width);
                        const nextListLayout =
                          maxCols < 2 && prev.listLayout?.[id] === 'horizontal'
                            ? { ...prev.listLayout, [id]: 'vertical' as const }
                            : prev.listLayout;
                        return { ...prev, widths: { ...prev.widths, [id]: width }, listLayout: nextListLayout };
                      })
                    }
                  >
                    {width}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label={`${draft.hidden.includes(id) ? 'Mostra' : 'Nascondi'} ${id}`}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    hidden: prev.hidden.includes(id) ? prev.hidden.filter((entry) => entry !== id) : [...prev.hidden, id],
                  }))
                }
              >
                {draft.hidden.includes(id) ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {builderCardSupportsHorizontal(id) && (() => {
              const currentWidth = builderCardWidth(draft, id);
              const maxCols = builderCardMaxHorizontalCols(id, currentWidth);
              const minWidth = builderCardMinHorizontalWidth(id);
              const activeCols = builderCardHorizontalCols(draft, id);
              const isHorizontal = activeCols > 1;
              return (
                <div className="orb-builder-orientation-options" role="group" aria-label={`Disposizione elenco ${BUILDER_CARDS.find((card) => card.id === id)?.label}`}>
                  <span>Elenco</span>
                  <button
                    type="button"
                    aria-pressed={!isHorizontal}
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        listLayout: { ...prev.listLayout, [id]: 'vertical' },
                      }))
                    }
                  >
                    <Rows3 size={12} /> Verticale
                  </button>
                  <button
                    type="button"
                    disabled={maxCols < 2}
                    aria-pressed={isHorizontal}
                    title={
                      maxCols < 2
                        ? `Per la vista orizzontale scegli dimensione almeno ${minWidth}`
                        : `Affianca fino a ${maxCols} elementi per riga`
                    }
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        listLayout: { ...prev.listLayout, [id]: 'horizontal' },
                      }))
                    }
                  >
                    <Columns2 size={12} /> Orizzontale {maxCols >= 2 ? `(max ${maxCols})` : `(dim. ≥ ${minWidth})`}
                  </button>
                </div>
              );
            })()}
            {id === 'covers' && (
              <div className="orb-builder-resource-options" role="group" aria-label="Dimensioni interne copertine">
                <span>Dim. card interne</span>
                {([1, 1.5, 2, 2.5, 3, 4] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={(draft.coversInnerSize ?? 2) === sz}
                    onClick={() => onChange((prev) => ({ ...prev, coversInnerSize: sz }))}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            )}
            {id === 'resources' && (
              <div className="orb-builder-resource-options" role="group" aria-label="Stato iniziale delle risorse">
                <span>All’apertura della schermata</span>
                {(['repo', 'website', 'images'] as const).map((key) => {
                  const open = builderResourceOpen(draft, scope === 'overview' ? 'overview' : 'folder')[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={open}
                      onClick={() => onChange((prev) => ({ ...prev, resourceOpen: { ...prev.resourceOpen, [key]: !open } }))}
                    >
                      {key === 'repo' ? 'Repository' : key === 'website' ? 'Website' : 'Immagini'}: {open ? 'Aperto' : 'Chiuso'}
                    </button>
                  );
                })}
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {error && <p className="tvw-inline-builder-error" role="alert">{error}</p>}

      <div className="tvw-inline-builder-footer">
        <button type="button" className="tvw-inline-builder-cancel" onClick={onClose} disabled={saving}>
          Annulla
        </button>
        <button
          type="button"
          className="tvw-inline-builder-save"
          disabled={saving || cardsForScope.every((id) => draft.hidden.includes(id))}
          onClick={onSave}
        >
          <Save size={14} /> {saving ? 'Salvataggio…' : 'Salva'}
        </button>
      </div>
    </aside>
  );
};
