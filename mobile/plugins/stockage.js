const { withGradleProperties } = require('expo/config-plugins');

/** Android limite par défaut le stockage de l'application à 6 Mo : trop peu pour enregistrer des cours. */
module.exports = (config) => withGradleProperties(config, (c) => {
  const key = 'AsyncStorage_db_size_in_MB';
  c.modResults = c.modResults.filter((p) => p.type !== 'property' || p.key !== key);
  c.modResults.push({ type: 'property', key, value: '100' });
  return c;
});
