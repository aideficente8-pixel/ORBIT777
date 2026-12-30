import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISCOVERY_RESOURCES, dedupeCatalogResources, withDiscoveryResources, getResourceDiscoveryFacets,
  matchesResourceDiscoveryFacets, filterRankedResources, rankedDiscoveryMeta,
} from '../src/data/discoveryCatalog.ts';

const resource = (id, name, url = '', extra = {}) => ({
  id, name, url, kind: 'repo', description: '', purpose: '', whenToUse: '',
  tags: [], status: 'candidate', notes: '', strengths: '', usedIn: [], ...extra,
});
const all = { category: 'all', kind: 'all', compatibility: 'all', installation: 'all' };

test('same-name resources with separate identities are never dropped, in either input order', () => {
  const a = resource('github:a', 'My Tool', 'https://github.com/example/a');
  const b = resource('local:b', 'My Tool');
  const c = resource('local:c', 'My Tool');
  for (const input of [[a,b,c], [c,b,a]]) {
    assert.deepEqual(dedupeCatalogResources(input), input);
  }
});

test('same normalized repository URL and same local ID are deduped, with first source preserved', () => {
  const a = resource('custom:a', 'My Tool', 'https://github.com/example/repo');
  const b = resource('github:b', 'Different label', 'https://GitHub.com/EXAMPLE/REPO.git/');
  const c = resource('local:c', 'Local Tool');
  const d = resource('local:c', 'Updated label');
  assert.deepEqual(dedupeCatalogResources([a,b,c,d]), [a,c]);
});

test('a matching label cannot claim or suppress a distinct discovery seed', () => {
  const seed = DISCOVERY_RESOURCES[0];
  const other = resource('local:unrelated', seed.name, 'https://example.org/another-product');
  const local = resource('local:url-less', seed.name);
  const result = withDiscoveryResources([other, local]);
  assert.equal(result.find(r => r.id === other.id).discovery, undefined);
  assert.equal(result.find(r => r.id === local.id).discovery, undefined);
  assert.ok(result.some(r => r.id === seed.id));
});

test('exact canonical URL enriches an existing record without creating a duplicate seed', () => {
  const seed = DISCOVERY_RESOURCES[0];
  const existing = resource('custom:seed', 'Alternative display name', seed.url + '/');
  const result = withDiscoveryResources([existing]);
  assert.equal(result.find(r => r.id === existing.id).discovery.category, seed.discovery.category);
  assert.equal(result.some(r => r.id === seed.id), false);
  assert.equal(result.filter(r => r.id === existing.id).length, 1);
});

test('a saved GitHub star does not count as installed', () => {
  const seed = DISCOVERY_RESOURCES[0];
  const star = resource('github:star', seed.name, seed.url, {
    status: 'active', isGithubStar: true, kind: 'github-star',
  });
  const enriched = withDiscoveryResources([star]).find(r => r.id === star.id);
  assert.equal(getResourceDiscoveryFacets(enriched).installation, 'Da verificare');
  assert.equal(getResourceDiscoveryFacets(enriched).compatibility, 'Da verificare');
  assert.equal(matchesResourceDiscoveryFacets(star, {...all, installation:'Verificato / In uso'}), false);
});

const seed = DISCOVERY_RESOURCES[0];
const rank = (id, project, score, installed, categoryResource, kind, free = true) => resource(id, id, 'https://example.org/' + id, {
  kind, isFreeOrOpenSource:free, status:'active', isGithubStar:true, description:'Controllo simulato',
  _rankProjectId:project, _rankScore:score,
  discovery:rankedDiscoveryMeta(categoryResource, installed, project, score, 'Controllo simulato'),
  usedIn: installed ? [project] : [],
});
const ranked = [
  rank('installed','orbit777',80,true,seed,'repo'),
  rank('candidate','orbit777',95,false,seed,'repo'),
  rank('unknown','forma',90,false,undefined,'github-star',false),
];
const ids = (filters = all, options = {}) => filterRankedResources(ranked, {
  projectIds:[], filters, search:'', freeOnly:false, ...options,
}).map(r => r.id);

test('AI Ranking applies every discovery facet and preserves descending scores', () => {
  assert.deepEqual(ids(), ['candidate', 'unknown', 'installed']);
  assert.deepEqual(ids({...all, category:seed.discovery.category}), ['candidate','installed']);
  assert.deepEqual(ids({...all, category:'Non classificata'}), ['unknown']);
  assert.deepEqual(ids({...all, kind:'repo'}), ['candidate','installed']);
  assert.deepEqual(ids({...all, compatibility:'Da verificare'}), ['candidate','unknown']);
  assert.deepEqual(ids({...all, installation:'Verificato / In uso'}), ['installed']);
  assert.deepEqual(ids({...all, category:seed.discovery.category, installation:'Da verificare'}), ['candidate']);
});

test('AI Ranking combines facets with project, search, free-only, and empty-result filters', () => {
  assert.deepEqual(ids(all,{projectIds:['forma']}), ['unknown']);
  assert.deepEqual(ids(all,{search:'Controllo simulato',freeOnly:true}), ['candidate','installed']);
  assert.deepEqual(ids({...all,kind:'repo'},{projectIds:['forma']}), []);
  assert.deepEqual(ids(all,{search:seed.discovery.commands[0].label}), ['candidate','installed']);
  assert.equal(ranked[1].discovery.installation, 'Da verificare');
});
