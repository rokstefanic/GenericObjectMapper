const { mapObject } = require("../src");

// Source object: the raw, deeply-nested data we want to reshape.
// Note that `user.contact` is missing entirely — we'll use that below
// to demonstrate how the mapper handles absent paths.
const input = {
  user: {
    id: "U001",
    profile: {
      fullName: "John Doe",
      birthDate: "1980-01-01"
    }
  },

  order: {
    details: {
      id: "ORD-123",
      type: "STANDARD",
      amount: 70
    }
  },

  system: {
    id: "SYS-01",
    components: [
      {
        id: "C1",
        displayName: "Main Module",
        type: "primary",
        status: {
          enabled: true
        }
      },
      {
        id: "C2",
        displayName: "Secondary Module",
        type: "secondary"
        // no `status` field here — used to demonstrate `default` on a nested mapping
      }
    ]
  },

  // Fields like this exist in the input but are intentionally NOT referenced
  // by the schema below, so they will be dropped from the output.
  externalServiceMetadata: {
    requestId: "REQ-999",
    rawPayloadSize: 123456,
    debugInfo: {
      someVeryDetailedData: "This will not be copied to the result"
    }
  }
};

// Translation schema: describes the SHAPE of the desired output and where
// each value should be pulled from in the source. Strings starting with
// "$." are JSONPath expressions resolved against the source object.
const translationSchema = {
  user: {
    // Simple path mapping: copies source.user.id verbatim.
    id: "$.user.id",

    // Object form with a fallback: if the path is missing/undefined,
    // the `default` value is used instead.
    name: {
      $value: "$.user.profile.fullName",
      default: "Unknown user"
    },

    birthDate: "$.user.profile.birthDate",

    // `omitIfMissing: true` — the source path doesn't exist, so this
    // key will be entirely absent from the output (rather than `undefined`).
    phoneNumber: {
      $value: "$.user.contact.phone",
      omitIfMissing: true
    }
  },

  order: {
    orderId: "$.order.details.id",
    type: "$.order.details.type",

    // Function mapper: receives the full source object and returns
    // a computed value. Useful for formatting or derived fields.
    amountLabel: source => {
      const amount = source.order?.details?.amount;

      if (amount == null) {
        return "Amount not available";
      }

      return `${amount} units`;
    }
  },

  system: {
    id: "$.system.id"
  },

  // Array mapping: `$array` is the source path to the input array,
  // and `$item` is the schema applied to each element. Inside `$item`,
  // JSONPath expressions are resolved relative to the CURRENT element.
  components: {
    $array: "$.system.components",
    $item: {
      id: "$.id",
      name: "$.displayName",
      type: "$.type",

      // Per-item fallback: the second component has no `status`, so
      // `enabled` will resolve to `false` for that item.
      enabled: {
        $value: "$.status.enabled",
        default: false
      },

      // Function mappers also work inside array items; the argument
      // is the current array element.
      statusLabel: item => {
        return item.status?.enabled ? "Enabled" : "Disabled";
      }
    }
  },

  // Intentionally references a path that doesn't exist on the input.
  // Demonstrates that `default` on an array mapping kicks in when the
  // source array is missing — here we get `[]` instead of `undefined`.
  missingArrayExample: {
    $array: "$.system.nonExistingArray",
    $item: {
      id: "$.id"
    },
    default: []
  }
};

// Run the mapping. `output` is a brand-new object shaped by the schema;
// the original `input` is not mutated.
const output = mapObject(input, translationSchema);

console.log("INPUT:");
console.log(JSON.stringify(input, null, 2));

console.log("\nOUTPUT:");
console.log(JSON.stringify(output, null, 2));
