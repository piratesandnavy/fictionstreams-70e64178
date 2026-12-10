import { it } from 'node:test';
import assert from 'node:assert/strict';
import { applyCharacterCards, CHARACTER_CARD_COST } from './producer-studio';
it('one character card costs 50 stars', () => assert.equal(CHARACTER_CARD_COST, 50));
it('co-producers reuse locked appearances instead of draft cast anchors', () => {
 assert.deepEqual(applyCharacterCards([{ name: 'Maya', anchor: 'old' }], [{ character_name: 'Maya', anchor: 'locked black bob', status: 'ready' }]), [{ name: 'Maya', anchor: 'locked black bob' }]);
});
it('unfinished cards never override saved appearances', () => {
 assert.equal(applyCharacterCards([{ name: 'Maya', anchor: 'original' }], [{ character_name: 'Maya', anchor: 'unfinished', status: 'generating' }])[0]?.anchor, 'original');
});
