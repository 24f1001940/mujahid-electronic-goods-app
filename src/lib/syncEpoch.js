export function normalizeSyncEpoch(value) {
  const epoch = Number(value);
  return Number.isSafeInteger(epoch) && epoch >= 0 ? epoch : 0;
}

export function isStaleSyncEpoch(localEpoch, cloudEpoch) {
  const cloud = normalizeSyncEpoch(cloudEpoch);
  return cloud > 0 && normalizeSyncEpoch(localEpoch) !== cloud;
}
