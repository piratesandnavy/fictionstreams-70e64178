import { it } from 'node:test';
import assert from 'node:assert/strict';
import { applyCharacterCards, CAST_ROYALTY, CHARACTER_CARD_COST, deckLabel, defaultDeck, producerRank } from './producer-studio';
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
it('a cast deck owner earns 2 stars per video unlock by another producer', () => assert.equal(CAST_ROYALTY, 2));
it('a producer starts on their own deck, else the author\'s, else the first', () => {
 const author = { id: 'a', isMine: false, official: true };
 const other = { id: 'o', isMine: false, official: false };
 const mine = { id: 'm', isMine: true, official: false };
 assert.equal(defaultDeck([other, author, mine])?.id, 'm');
 assert.equal(defaultDeck([other, author])?.id, 'a');
 assert.equal(defaultDeck([other])?.id, 'o');
 assert.equal(defaultDeck([]), null);
});
it('the author\'s untitled deck reads as Canon and a titled deck keeps its title', () => {
 assert.equal(deckLabel({ title: null, official: true, style: 'anime' }), 'Canon');
 assert.equal(deckLabel({ title: 'Gothic Noir Cut', official: true, style: 'anime' }), 'Gothic Noir Cut');
});
