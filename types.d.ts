// Type definitions for http-fields
// Project: https://github.com/johnhenry/http-fields

export type FieldType = "list" | "dictionary" | "item";

// Basic item types
export type BareItemValue =
  | number
  | string
  | boolean
  | TokenValue
  | DecimalValue
  | BinaryValue
  | DateValue
  | DisplayStringValue;

// Structured item types
export interface TokenValue {
  type: "token";
  value: string;
}

export interface DecimalValue {
  type: "decimal";
  value: number;
}

export interface BinaryValue {
  type: "binary";
  value: string; // Base64 encoded
  decoded?: string; // Decoded bytes, one character per byte (not UTF-8 text)
}

export interface DateValue {
  type: "date";
  value: Date;
  /**
   * Exact timestamp in seconds. Always valid, even when the timestamp is
   * outside the range a JavaScript Date can represent (value is then an
   * Invalid Date). When present, serialize() uses it instead of `value`.
   */
  seconds?: number;
}

export interface DisplayStringValue {
  type: "displaystring";
  value: string; // Unicode string
}

// Parameters type
export type Parameters = Record<string, BareItemValue>;

// Item with parameters
export interface Item {
  value: BareItemValue | InnerList;
  parameters: Parameters;
}

// Inner list type
export type InnerList = Item[];

// List type (array of items)
export type List = Item[];

// Dictionary type
export type Dictionary = Record<string, Item>;

// Parse result types
export type ParseResult<T extends FieldType> = T extends "list"
  ? List
  : T extends "dictionary"
  ? Dictionary
  : T extends "item"
  ? Item
  : never;

// Result of auto-detecting a structured field's type while parsing it
export type ParseAutoResult =
  | { value: Dictionary; type: "dictionary" }
  | { value: Item; type: "item" }
  | { value: List; type: "list" };

// Main HTTPFields interface
export interface HTTPFieldsAPI {
  /**
   * Parse a structured field string into JSON
   * @param fieldValue The HTTP field value to parse
   * @param fieldType The type of structured field
   * @returns Parsed structure
   * @throws Error if parsing fails
   */
  parse<T extends FieldType>(fieldValue: string, fieldType: T): ParseResult<T>;

  /**
   * Auto-detect and parse a structured field value. Tries dictionary, item,
   * then list (most restrictive to most permissive) and returns the first
   * type that parses successfully.
   * @param fieldValue The HTTP field value to parse
   * @returns The parsed value along with the detected field type
   * @throws Error if the value cannot be parsed as any structured field type
   */
  parseAuto(fieldValue: string): ParseAutoResult;

  /**
   * Serialize a JSON structure to a structured field string
   * @param data The data structure to serialize
   * @param fieldType The type of structured field
   * @returns Serialized field value string
   * @throws Error if serialization fails
   */
  serialize(data: List, fieldType: "list"): string;
  serialize(data: Dictionary, fieldType: "dictionary"): string;
  serialize(data: Item, fieldType: "item"): string;

  /**
   * Create a token value
   * @param value Token string
   * @returns Token object
   */
  token(value: string): TokenValue;

  /**
   * Create a decimal value. Needed for whole-valued decimals (e.g. 1.0),
   * which are indistinguishable from integers as plain JS numbers.
   * @param value Numeric value to serialize as an RFC 8941 decimal
   * @returns Decimal object
   */
  decimal(value: number): DecimalValue;

  /**
   * Create a binary value
   * @param base64Value Base64 encoded string
   * @returns Binary object
   */
  binary(base64Value: string): BinaryValue;

  /**
   * Create a date value (RFC 9651)
   * @param dateValue JavaScript Date object
   * @returns Date object
   */
  date(dateValue: Date): DateValue;

  /**
   * Create a display string value (RFC 9651)
   * @param unicodeValue Unicode string
   * @returns Display string object
   */
  displayString(unicodeValue: string): DisplayStringValue;
}

// Named exports for the main API functions
export declare const parse: HTTPFieldsAPI['parse'];
export declare const parseAuto: HTTPFieldsAPI['parseAuto'];
export declare const serialize: HTTPFieldsAPI['serialize'];
export declare const token: HTTPFieldsAPI['token'];
export declare const decimal: HTTPFieldsAPI['decimal'];
export declare const binary: HTTPFieldsAPI['binary'];
export declare const date: HTTPFieldsAPI['date'];
export declare const displayString: HTTPFieldsAPI['displayString'];

// Utility types for more advanced usage

/**
 * Extract the value type from an Item
 */
export type ItemValue<T extends Item> = T["value"];

/**
 * Extract parameters from an Item
 */
export type ItemParameters<T extends Item> = T["parameters"];

/**
 * Create an Item type with specific value and parameter types
 */
export type TypedItem<
  V extends BareItemValue | InnerList,
  P extends Partial<Record<keyof P, BareItemValue>> = Parameters
> = {
  value: V;
  parameters: P;
};

/**
 * Create a Dictionary with specific key-value types
 */
export type TypedDictionary<
  T extends Record<string, Item> = Record<string, Item>
> = T;

/**
 * Helper type for creating strongly-typed structured fields
 */
export namespace TypedHTTPFields {
  // Simple item types
  export type IntegerItem = TypedItem<number>;
  export type StringItem = TypedItem<string>;
  export type BooleanItem = TypedItem<boolean>;
  export type TokenItem = TypedItem<TokenValue>;
  export type BinaryItem = TypedItem<BinaryValue>;
  export type DateItem = TypedItem<DateValue>;
  export type DisplayStringItem = TypedItem<DisplayStringValue>;

  // Common parameter patterns
  export type QualityParameters = {
    q?: number;
  };

  export type CharsetParameters = {
    charset?: string;
  };

  export type VersionParameters = {
    version?: number | string;
  };

  // Typed items with common parameters
  export type AcceptItem = TypedItem<TokenValue, QualityParameters>;
  export type ContentTypeItem = TypedItem<TokenValue, CharsetParameters>;
  export type ApiVersionItem = TypedItem<
    TokenValue | number,
    VersionParameters
  >;

  // Common dictionary patterns
  export type CacheControlDictionary = TypedDictionary & {
    "max-age"?: IntegerItem;
    private?: BooleanItem;
    public?: BooleanItem;
    "must-revalidate"?: BooleanItem;
    "no-cache"?: BooleanItem;
    "no-store"?: BooleanItem;
  };

  export type SecurityPolicyDictionary = TypedDictionary & {
    "default-src"?: TypedItem<InnerList>;
    "script-src"?: TypedItem<InnerList>;
    "style-src"?: TypedItem<InnerList>;
    "img-src"?: TypedItem<InnerList>;
  };
}
