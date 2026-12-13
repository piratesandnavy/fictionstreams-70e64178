import assert from 'node:assert/strict';
import { it } from 'node:test';
import { supabaseAdmin } from '../integrations/supabase/client.server';

// Creates an isolated account and removes every fixture in finally.
const enabled = process.env['PRODUCER_REDESIGN_TEST'] === '1';

it('character-card redesign charges once and preserves the old card on rejected attempts', { skip: !enabled }, async () => {
 let userId: string | null = null;
 let storyId: string | null = null;
 let cardId: string | null = null;
 try {
  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({ email: `redesign-${crypto.randomUUID()}@example.com`, password: `Test-${crypto.randomUUID()}`, email_confirm: true });
  assert.equal(createError, null);
  assert.ok(created.user);
  userId = created.user.id;
  storyId = `redesign-test-${crypto.randomUUID()}`;
  cardId = crypto.randomUUID();
  const oldPath = `characters/${cardId}-old.png`;
  const newPath = `characters/${cardId}-new.png`;

  const { error: storyError } = await supabaseAdmin.from('stories').insert({ id: storyId, title: 'Redesign test', tagline: 'Isolated fixture', author_id: userId, story_cast: [{ name: 'Test Character', anchor: 'test anchor' }] });
  assert.equal(storyError, null);
  const { error: walletError } = await supabaseAdmin.from('wallet_balances').upsert({ user_id: userId, available: 500, pending: 0 });
  assert.equal(walletError, null);
  const { error: cardError } = await supabaseAdmin.from('character_cards').insert({ id: cardId, story_id: storyId, character_name: 'Test Character', anchor: 'test anchor', style: 'watercolor', producer_id: userId, media_path: oldPath, status: 'ready', cost: 50 });
  assert.equal(cardError, null);

  const stale = await supabaseAdmin.rpc('redesign_character_card', { _card_id: cardId, _user_id: userId, _media_path: newPath, _expected_media_path: 'characters/stale.png' });
  assert.match(stale.error?.message ?? '', /changed before the redesign finished/);
  const { data: afterStale } = await supabaseAdmin.from('character_cards').select('media_path').eq('id', cardId).single();
  const { data: staleWallet } = await supabaseAdmin.from('wallet_balances').select('available').eq('user_id', userId).single();
  assert.equal(afterStale?.media_path, oldPath);
  assert.equal(Number(staleWallet?.available), 500);

  const paid = await supabaseAdmin.rpc('redesign_character_card', { _card_id: cardId, _user_id: userId, _media_path: newPath, _expected_media_path: oldPath });
  assert.equal(paid.error, null);
  assert.equal(paid.data, oldPath);
  const { data: afterSuccess } = await supabaseAdmin.from('character_cards').select('media_path,producer_id').eq('id', cardId).single();
  const { data: paidWallet } = await supabaseAdmin.from('wallet_balances').select('available').eq('user_id', userId).single();
  assert.equal(afterSuccess?.media_path, newPath);
  assert.equal(afterSuccess?.producer_id, userId);
  assert.equal(Number(paidWallet?.available), 450);

  const { error: lowWalletError } = await supabaseAdmin.from('wallet_balances').update({ available: 49 }).eq('user_id', userId);
  assert.equal(lowWalletError, null);
  const insufficient = await supabaseAdmin.rpc('redesign_character_card', { _card_id: cardId, _user_id: userId, _media_path: 'characters/rejected.png', _expected_media_path: newPath });
  assert.match(insufficient.error?.message ?? '', /costs 50 stars/);
  const { data: afterInsufficient } = await supabaseAdmin.from('character_cards').select('media_path').eq('id', cardId).single();
  const { data: insufficientWallet } = await supabaseAdmin.from('wallet_balances').select('available').eq('user_id', userId).single();
  assert.equal(afterInsufficient?.media_path, newPath);
  assert.equal(Number(insufficientWallet?.available), 49);
 } finally {
  if (cardId) await supabaseAdmin.from('character_cards').delete().eq('id', cardId);
  if (storyId) await supabaseAdmin.from('stories').delete().eq('id', storyId);
  if (userId) await supabaseAdmin.auth.admin.deleteUser(userId);
 }
});
