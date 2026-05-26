# generic-object-mapper

A small reusable utility for reshaping a large, nested JavaScript object into a smaller, cleaner object based on a declarative mapping schema.

The main idea is to avoid hardcoding transformation logic throughout the codebase. Instead of manually copying fields from one object to another, you define a schema that describes the desired output structure and where each value should come from.

## Intended Use

The mapper is intended to sit in a data processing pipeline after raw data has been collected from external services, but before that data is passed further into the application.

Typical pipeline:

```txt
raw external data
        ↓
mapObject(source, schema)
        ↓
smaller normalized object
        ↓
application logic / user editing / validation
```

This is useful when external services return large, deeply nested JSON objects, but the application only needs a subset of the data.

It is also useful when the resulting object needs to have a stable application-specific structure, regardless of how complex or inconsistent the original source data is.

---

## Installation

From a local checkout:

```bash
npm install /path/to/generic-object-mapper
```

Or, if published to a registry:

```bash
npm install generic-object-mapper
```

## Usage

```js
const { mapObject } = require("generic-object-mapper");

const source = {
  user: {
    id: "U001",
    profile: { fullName: "John Doe" }
  }
};

const schema = {
  userId: "$.user.id",
  userName: "$.user.profile.fullName"
};

const result = mapObject(source, schema);
// { userId: "U001", userName: "John Doe" }
```

## API

### `mapObject(source, schema)`

Transforms `source` into a new object according to `schema`. Returns the mapped object.

### `getByPath(source, path)`

Reads a value from `source` using a dot-separated path, optionally prefixed with `$.`. Returns `undefined` when any segment along the path is missing.

```js
const { getByPath } = require("generic-object-mapper");

getByPath({ a: { b: { c: 1 } } }, "$.a.b.c"); // 1
getByPath({ a: { b: { c: 1 } } }, "a.b.c");   // 1
getByPath({ a: {} }, "$.a.b.c");              // undefined
```

---

## Schema Features

### 1. Direct Path Mapping

```js
const schema = {
  userId: "$.user.id"
};
```

Copies a value from the source object into the result object.

### 2. Safe Access to Missing Properties

```js
const schema = {
  name: "$.user.profile.fullName"
};
```

Behaves similarly to `source?.user?.profile?.fullName`. If any intermediate property does not exist, the mapper returns `undefined` instead of throwing an error. This allows the schema to be resilient to missing data in the source object.

### 3. Default Values

```js
const schema = {
  name: {
    $value: "$.user.profile.fullName",
    default: "Unknown user"
  }
};
```

If the source value does not exist, the result will contain `"Unknown user"`.

### 4. Omitting Missing Fields

```js
const schema = {
  phoneNumber: {
    $value: "$.user.contact.phone",
    omitIfMissing: true
  }
};
```

If `user.contact.phone` does not exist, `phoneNumber` will not be added to the output object.

### 5. Nested Output Objects

```js
const schema = {
  user: {
    id: "$.user.id",
    name: "$.user.profile.fullName"
  }
};
```

The schema can define the structure of the resulting object.

### 6. Array Mapping

```js
const schema = {
  components: {
    $array: "$.system.components",
    $item: {
      id: "$.id",
      name: "$.displayName",
      type: "$.type"
    }
  }
};
```

Each item in the source array is mapped using the `$item` sub-schema. If the array does not exist in the source object, the mapper returns an empty array by default (or the configured `default`).

### 7. Computed Fields

When simple path mapping is not enough, a rule can be a function.

```js
const schema = {
  amountLabel: source => {
    const amount = source.order?.details?.amount;
    if (amount == null) {
      return "Amount not available";
    }
    return `${amount} units`;
  }
};
```

This allows custom logic while keeping most of the schema declarative.

### 8. Value Transforms

A `$value` rule can include a `transform` function to post-process the extracted value.

```js
const schema = {
  birthYear: {
    $value: "$.user.profile.birthDate",
    transform: (value) => value ? Number(value.slice(0, 4)) : null
  }
};
```

---

## Running the Example

A runnable example lives in `example/example.js`:

```bash
node example/example.js
```

Or via the npm script:

```bash
npm run example
```

---

## Building a Distributable Copy

To produce a self-contained folder you can drop into another project, run:

```bash
npm run build
```

This generates a `dist/` directory containing the module's `src/`, `package.json`, and `README.md`. The `dist/` folder is what you ship — it does not include the example, scripts, or the development copy of `package.json`.

### Using the build output

You have two ways to consume the generated `dist/` from another application:

**1. Copy the folder directly into your other project:**

```bash
cp -R /path/to/generic-object-mapper/dist /path/to/your-app/vendor/generic-object-mapper
```

Then require it via relative path:

```js
const { mapObject } = require("./vendor/generic-object-mapper");
```

**2. Install it as a local npm dependency (recommended):**

From inside your other application:

```bash
npm install /absolute/path/to/generic-object-mapper/dist
```

> Note: use an absolute path, or a relative path that starts with `./` or `../`. A bare `npm install dist` will install the unrelated `dist` package from the npm registry instead.

This adds `generic-object-mapper` to your app's `package.json` and lets you import it normally:

```js
const { mapObject } = require("generic-object-mapper");
```

### Cleaning the build output

```bash
npm run clean
```

Removes the `dist/` directory.

---

## Project Layout

```txt
generic-object-mapper/
├── package.json
├── README.md
├── src/
│   └── index.js        ← the mapper implementation
├── example/
│   └── example.js      ← end-to-end usage example
└── scripts/
    └── build.js        ← produces dist/ for copying into other apps
```

---

## Summary

`generic-object-mapper` provides a generic way to transform large nested JSON objects into smaller application-specific objects.

It supports:

- direct path mapping
- nested output objects
- safe access to missing properties
- default values
- omitted missing fields
- array mapping
- computed fields
- value transforms
- reusable translation schemas

The conversion logic remains generic, while each use case defines only its own translation schema.
