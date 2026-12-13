// FORK: dev experiments are the ones with "dev_" in their name (e.g. "XDR: dev_DQR"). The runs
// and experiments lists filter on their IDs, since the upstream API has no "doesn't contain".

import { V2beta1Filter, V2beta1Predicate, V2beta1PredicateOperation } from 'src/apisv2beta1/filter';
import { Apis } from './Apis';

export const DEV_MARKER = 'dev_';

export async function listDevExperimentIds(namespace?: string): Promise<string[]> {
  // The API's substring match is a LIKE, where '_' matches any character, so recheck the name
  const filter: V2beta1Filter = {
    predicates: [
      {
        key: 'name',
        operation: V2beta1PredicateOperation.ISSUBSTRING,
        string_value: DEV_MARKER,
      },
    ],
  };
  const ids: string[] = [];
  let pageToken = '';
  do {
    const response = await Apis.experimentServiceApiV2.listExperiments(
      pageToken,
      100,
      undefined,
      encodeURIComponent(JSON.stringify(filter)),
      namespace,
    );
    for (const experiment of response.experiments || []) {
      if (experiment.experiment_id && experiment.display_name?.includes(DEV_MARKER)) {
        ids.push(experiment.experiment_id);
      }
    }
    pageToken = response.next_page_token || '';
  } while (pageToken);
  return ids;
}

// Predicates on experiment_id (a key of both runs and experiments) selecting the dev ones or the rest
export function devExperimentPredicates(ids: string[], dev: boolean): V2beta1Predicate[] {
  if (dev) {
    // With no dev experiments, match nothing: no experiment has an empty ID
    return ids.length
      ? [
          {
            key: 'experiment_id',
            operation: V2beta1PredicateOperation.IN,
            string_values: { values: ids },
          },
        ]
      : [{ key: 'experiment_id', operation: V2beta1PredicateOperation.EQUALS, string_value: '' }];
  }
  return ids.map(id => ({
    key: 'experiment_id',
    operation: V2beta1PredicateOperation.NOTEQUALS,
    string_value: id,
  }));
}
