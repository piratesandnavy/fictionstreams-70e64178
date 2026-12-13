import { it } from 'node:test';
import assert from 'node:assert/strict';
import { applyCharacterCards, CHARACTER_CARD_COST, producerRank } from './producer-studio';
it('one character card costs 50 stars', () => assert.equal(CHARACTER_CARD_COST, 50));
it('a producer with no ready videos starts as Production Assistant', () => assert.equal(producerRank(0).title, 'Production Assistant'));
it('one ready video earns Junior Producer', () => {
 assert.equal(producerRank(1).title, 'Junior Producer');
 assert.equal(producerRank(2).title, 'Junior Producer');
});
it('three ready videos earn Associate Producer', () => {
 assert.equal(producerRank(3).title, 'Associate Producer');
 assert.equal(producerRank(5).title, 'Associate Producer');
});
it('six ready videos earn Producer', () => {
 assert.equal(producerRank(6).title, 'Producer');
 assert.equal(producerRank(9).title, 'Producer');
});
it('ten ready videos earn Executive Producer and the crown', () => {
 assert.equal(producerRank(10).title, 'Executive Producer');
 assert.equal(producerRank(10).executive, true);
});
it('co-producers reuse locked appearances instead of draft cast anchors', () => {
 assert.deepEqual(applyCharacterCards([{ name: 'Maya', anchor: 'old' }], [{ character_name: 'Maya', anchor: 'locked black bob', status: 'ready' }]), [{ name: 'Maya', anchor: 'locked black bob' }]);
});
it('unfinished cards never override saved appearances', () => {
 assert.equal(applyCharacterCards([{ name: 'Maya', anchor: 'original' }], [{ character_name: 'Maya', anchor: 'unfinished', status: 'generating' }])[0]?.anchor, 'original');
});
