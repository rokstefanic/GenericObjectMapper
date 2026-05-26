const SKIP_FIELD = Symbol("SKIP_FIELD");

function getByPath(source, path) {
  if (!path || typeof path !== "string") {
    return undefined;
  }

  const cleanPath = path.startsWith("$.")
    ? path.slice(2)
    : path;

  if (!cleanPath) {
    return source;
  }

  return cleanPath.split(".").reduce((current, key) => {
    if (current == null) {
      return undefined;
    }

    return current[key];
  }, source);
}

function mapObject(source, schema) {
  const result = {};

  for (const [targetKey, rule] of Object.entries(schema)) {
    const value = applyRule(source, rule);

    if (value === SKIP_FIELD) {
      continue;
    }

    result[targetKey] = value;
  }

  return result;
}

function applyRule(source, rule) {
  if (typeof rule === "string") {
    return getByPath(source, rule);
  }

  if (typeof rule === "function") {
    return rule(source);
  }

  if (Array.isArray(rule)) {
    return rule.map(itemRule => applyRule(source, itemRule));
  }

  if (rule && typeof rule === "object") {
    if (rule.$array) {
      const arraySource = getByPath(source, rule.$array);

      if (!Array.isArray(arraySource)) {
        if ("default" in rule) {
          return rule.default;
        }

        return [];
      }

      return arraySource.map(item => mapObject(item, rule.$item || {}));
    }

    if (rule.$value) {
      const value = getByPath(source, rule.$value);

      if (value === undefined) {
        if ("default" in rule) {
          return rule.default;
        }

        if (rule.omitIfMissing) {
          return SKIP_FIELD;
        }
      }

      if (rule.transform) {
        return rule.transform(value, source);
      }

      return value;
    }

    return mapObject(source, rule);
  }

  return rule;
}

module.exports = {
  mapObject,
  getByPath
};