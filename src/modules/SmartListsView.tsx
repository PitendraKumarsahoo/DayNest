import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatMoney } from '../lib/format';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import type { ShoppingItem, ShoppingList } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  EmptyStateCard,
  PageHeaderCard,
  ProgressTrack,
  compactInputCls,
  inputBaseCls,
  labelBaseCls,
  secondaryBtnCls,
  tintedSurfaceCls,
} from '../components/ui/Primitives';

interface SmartListsViewProps {
  lists: ShoppingList[];
  currency: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const SmartListsView: React.FC<SmartListsViewProps> = ({
  lists,
  currency,
  onRefresh,
  onToast,
}) => {
  const accent = MODULE_ACCENTS.lists;
  const [selectedListId, setSelectedListId] = useState<string | null>(lists[0]?.id ?? null);
  const [newListName, setNewListName] = useState('');
  const [listModalOpen, setListModalOpen] = useState(false);
  const [renamingList, setRenamingList] = useState<ShoppingList | null>(null);

  const [itemForm, setItemForm] = useState({
    name: '',
    quantity: '1',
    estimatedPrice: '',
  });
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [itemEditForm, setItemEditForm] = useState({
    name: '',
    quantity: '1',
    estimatedPrice: '0',
  });

  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete-list' | 'delete-item' | 'clear-purchased';
    id: string;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeList = useMemo(() => {
    if (lists.length === 0) return null;
    return lists.find((l) => l.id === selectedListId) ?? lists[0];
  }, [lists, selectedListId]);

  const stats = useMemo(() => {
    if (!activeList) return { total: 0, purchased: 0, totalCost: 0, remainingCost: 0, pct: 0 };
    const total = activeList.items.length;
    const purchased = activeList.items.filter((i) => i.isPurchased).length;
    const totalCost = activeList.items.reduce(
      (sum, i) => sum + Number(i.quantity || 1) * Number(i.estimatedPrice || 0),
      0,
    );
    const remainingCost = activeList.items
      .filter((i) => !i.isPurchased)
      .reduce((sum, i) => sum + Number(i.quantity || 1) * Number(i.estimatedPrice || 0), 0);
    const pct = total > 0 ? Math.round((purchased / total) * 100) : 0;
    return { total, purchased, totalCost, remainingCost, pct };
  }, [activeList]);

  const handleSaveList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) {
      onToast('error', 'List name is required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch(
        renamingList ? `/api/shopping-lists/${renamingList.id}` : '/api/shopping-lists',
        {
          method: renamingList ? 'PATCH' : 'POST',
          body: JSON.stringify({ name: newListName.trim() }),
        },
      );
      if (!res.ok) throw new Error('Failed to save list');
      const data = await res.json();
      await onRefresh();
      if (!renamingList && data.list?.id) {
        setSelectedListId(data.list.id);
      }
      setListModalOpen(false);
      setNewListName('');
      setRenamingList(null);
      onToast('success', renamingList ? 'List renamed.' : 'Shopping list created.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save list.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    if (!itemForm.name.trim()) {
      onToast('error', 'Item name is required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/shopping-lists/${activeList.id}/items`, {
        method: 'POST',
        body: JSON.stringify({
          name: itemForm.name.trim(),
          quantity: Number(itemForm.quantity || 1),
          estimatedPrice: Number(itemForm.estimatedPrice || 0),
        }),
      });
      if (!res.ok) throw new Error('Failed to add item');
      await onRefresh();
      setItemForm({ name: '', quantity: '1', estimatedPrice: '' });
      onToast('success', 'Item added to list.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to add item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleItem = async (item: ShoppingItem) => {
    try {
      const res = await authFetch(`/api/shopping-items/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPurchased: !item.isPurchased }),
      });
      if (!res.ok) throw new Error('Failed to update item');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update item.');
    }
  };

  const handleSaveItemEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !itemEditForm.name.trim()) return;
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/shopping-items/${editingItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: itemEditForm.name.trim(),
          quantity: Number(itemEditForm.quantity || 1),
          estimatedPrice: Number(itemEditForm.estimatedPrice || 0),
        }),
      });
      if (!res.ok) throw new Error('Failed to update item');
      await onRefresh();
      setEditingItem(null);
      onToast('success', 'Item updated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      if (confirmAction.type === 'delete-list') {
        const res = await authFetch(`/api/shopping-lists/${confirmAction.id}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('Failed to delete list');
        setSelectedListId(null);
        onToast('success', 'Shopping list deleted.');
      } else if (confirmAction.type === 'delete-item') {
        const res = await authFetch(`/api/shopping-items/${confirmAction.id}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('Failed to delete item');
        onToast('success', 'Item removed.');
      } else if (confirmAction.type === 'clear-purchased') {
        const res = await authFetch(
          `/api/shopping-lists/${confirmAction.id}/clear-purchased`,
          { method: 'POST' },
        );
        if (!res.ok) throw new Error('Failed to clear purchased items');
        onToast('success', 'Purchased items cleared.');
      }
      await onRefresh();
      setConfirmAction(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeaderCard
        icon={<ShoppingCart className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="Smart Lists"
        subtitle={`Organize groceries, household supplies, and estimated costs in ${currency}.`}
        actions={
          <button
            type="button"
            onClick={() => {
              setRenamingList(null);
              setNewListName('');
              setListModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-[#7C3A06] shadow-lg hover:bg-[#FFF0D3] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-5 w-5 text-[#D97706]" />
            <span>New List</span>
          </button>
        }
      />

      {lists.length === 0 ? (
        <EmptyStateCard
          surfaceCls={tintedSurfaceCls.amber}
          icon={<ShoppingCart className="h-6 w-6" />}
          iconContainerCls="dn-lists-gradient text-white"
          title="No shopping lists yet"
          description="Create your first list (e.g. Weekly Groceries or Pharmacy) to track items and estimated checkout costs."
          action={
            <button
              type="button"
              onClick={() => {
                setRenamingList(null);
                setNewListName('');
                setListModalOpen(true);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold cursor-pointer ${accent.buttonCls}`}
            >
              <Plus className="h-5 w-5" />
              <span>Create First List</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Lists Sidebar — Warm Amber Surface */}
          <div className={`${tintedSurfaceCls.amber} p-4 sm:p-5 space-y-2.5 h-fit`}>
            <p className="px-2 text-[15px] font-semibold text-[#7C3A06] dark:text-[#FFBC55]">
              Your Lists ({lists.length})
            </p>
            {lists.map((l) => {
              const active = activeList?.id === l.id;
              const purchased = l.items.filter((i) => i.isPurchased).length;
              return (
                <div
                  key={l.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 transition-all ${
                    active
                      ? 'dn-lists-gradient text-white shadow-sm'
                      : 'bg-white/65 dark:bg-[#1B2745]/75 hover:bg-white/95 dark:hover:bg-[#243055] text-[#2D1D06] dark:text-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedListId(l.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <p className="text-[15px] font-semibold truncate">{l.name}</p>
                    <p className="mt-0.5 text-[13.5px] opacity-85 font-mono tabular-nums">
                      {purchased}/{l.items.length} bought
                    </p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingList(l);
                        setNewListName(l.name);
                        setListModalOpen(true);
                      }}
                      className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                      aria-label="Rename list"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          type: 'delete-list',
                          id: l.id,
                          label: l.name,
                        })
                      }
                      className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                      aria-label="Delete list"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active List Content */}
          {activeList && (
            <div className="lg:col-span-3 space-y-5">
              {/* Summary Bar */}
              <div className={`${tintedSurfaceCls.amber} p-6 space-y-3.5`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#2D1D06] dark:text-white">
                      {activeList.name}
                    </h2>
                    <p className="mt-1 text-[14px] font-medium text-[#7C3A06] dark:text-slate-300 font-mono tabular-nums">
                      {stats.purchased} of {stats.total} purchased · Total est.{' '}
                      {formatMoney(stats.totalCost, currency)} · Remaining{' '}
                      {formatMoney(stats.remainingCost, currency)}
                    </p>
                  </div>
                  {stats.purchased > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          type: 'clear-purchased',
                          id: activeList.id,
                          label: `${stats.purchased} purchased item(s)`,
                        })
                      }
                      className={secondaryBtnCls}
                    >
                      Clear Purchased
                    </button>
                  )}
                </div>
                <ProgressTrack
                  value={stats.pct}
                  barCls="dn-lists-gradient"
                  trackCls="bg-white/75 dark:bg-[#1B2745]"
                  heightCls="h-2.5"
                />
              </div>

              {/* Add Item Form */}
              <form
                onSubmit={handleAddItem}
                className={`${tintedSurfaceCls.amber} p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3`}
              >
                <input
                  type="text"
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm((s) => ({ ...s, name: e.target.value }))}
                  placeholder="Item name (e.g. Basmati Rice 5kg)"
                  className={`sm:col-span-6 ${compactInputCls} py-2.5 text-[15px]`}
                />
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={itemForm.quantity}
                  onChange={(e) => setItemForm((s) => ({ ...s, quantity: e.target.value }))}
                  placeholder="Qty"
                  aria-label="Quantity"
                  className={`sm:col-span-2 ${compactInputCls} py-2.5 text-[15px] font-mono`}
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={itemForm.estimatedPrice}
                  onChange={(e) => setItemForm((s) => ({ ...s, estimatedPrice: e.target.value }))}
                  placeholder={`Price (${currency})`}
                  aria-label="Estimated unit price"
                  className={`sm:col-span-2 ${compactInputCls} py-2.5 text-[15px] font-mono`}
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className={`sm:col-span-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold cursor-pointer disabled:opacity-60 ${accent.buttonCls}`}
                >
                  Add
                </button>
              </form>

              {/* Items List */}
              <div className={`${tintedSurfaceCls.amber} p-4 sm:p-5 space-y-2.5`}>
                {activeList.items.length === 0 ? (
                  <p className="p-6 text-center text-[14px] font-medium text-[#7C3A06]/80 dark:text-slate-300">
                    This list is empty. Add your first item above.
                  </p>
                ) : (
                  activeList.items.map((item) => {
                    const lineTotal =
                      Number(item.quantity || 1) * Number(item.estimatedPrice || 0);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/65 dark:border-[#FFBC55]/20 bg-white/75 dark:bg-[#1B2745]/85 p-4 flex items-center justify-between gap-4 hover:bg-white dark:hover:bg-[#232F55] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleItem(item)}
                          className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer"
                        >
                          {item.isPurchased ? (
                            <CheckCircle2 className="h-5 w-5 text-[#0D9488] dark:text-[#21C9AC] shrink-0" />
                          ) : (
                            <Circle className="h-5 w-5 text-[#D97706] hover:text-[#EA580C] shrink-0 transition-colors" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-[15px] sm:text-base font-semibold truncate ${
                                item.isPurchased
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-[#2D1D06] dark:text-white'
                              }`}
                            >
                              {item.name}
                            </p>
                            <p className="mt-0.5 text-[14px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                              Qty {Number(item.quantity)} ×{' '}
                              {formatMoney(item.estimatedPrice, currency)}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-[15px] font-bold text-[#2D1D06] dark:text-white tabular-nums">
                            {formatMoney(lineTotal, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setItemEditForm({
                                name: item.name,
                                quantity: item.quantity,
                                estimatedPrice: item.estimatedPrice,
                              });
                            }}
                            className="p-1.5 text-slate-500 hover:text-[#171A3A] dark:hover:text-white cursor-pointer"
                            aria-label="Edit item"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                type: 'delete-item',
                                id: item.id,
                                label: item.name,
                              })
                            }
                            className="p-1.5 text-slate-500 hover:text-[#BE185D] cursor-pointer"
                            aria-label="Delete item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* List Modal */}
      {listModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveList}
            className="dn-modal-enter w-full max-w-sm rounded-2xl border border-[#FFBC55]/40 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] font-semibold text-[#171A3A] dark:text-white">
                {renamingList ? 'Rename Shopping List' : 'New Shopping List'}
              </h2>
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="p-1.5 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="Weekly Groceries"
              className={inputBaseCls}
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className={secondaryBtnCls}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-5 py-2.5 text-[15px] font-semibold cursor-pointer ${accent.buttonCls}`}
              >
                {renamingList ? 'Save' : 'Create List'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveItemEdit}
            className="dn-modal-enter w-full max-w-sm rounded-2xl border border-[#FFBC55]/40 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] font-semibold text-[#171A3A] dark:text-white">
                Edit Item
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className={labelBaseCls}>Item Name</label>
              <input
                type="text"
                required
                value={itemEditForm.name}
                onChange={(e) => setItemEditForm((s) => ({ ...s, name: e.target.value }))}
                className={inputBaseCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelBaseCls}>Quantity</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={itemEditForm.quantity}
                  onChange={(e) => setItemEditForm((s) => ({ ...s, quantity: e.target.value }))}
                  className={`${inputBaseCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Est. Unit Price</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={itemEditForm.estimatedPrice}
                  onChange={(e) =>
                    setItemEditForm((s) => ({ ...s, estimatedPrice: e.target.value }))
                  }
                  className={`${inputBaseCls} font-mono`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className={secondaryBtnCls}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-5 py-2.5 text-[15px] font-semibold cursor-pointer ${accent.buttonCls}`}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'clear-purchased'
            ? 'Clear purchased items'
            : confirmAction?.type === 'delete-list'
              ? 'Delete shopping list'
              : 'Remove item'
        }
        message={`Are you sure you want to remove ${confirmAction?.label ?? ''}?`}
        confirmLabel="Confirm"
        loading={submitting}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
