import * as Y from 'yjs'

/**
 * Guess AbstractType
 *
 * Don't use it in production!
 * See https://github.com/yjs/yjs/issues/563
 */
export function guessType (abstractType: any): any {
  if (abstractType.constructor === Y.Array) {
    return Y.Array
  }
  if (abstractType.constructor === Y.Map) {
    return Y.Map
  }
  if (abstractType._map.size) {
    return Y.Map
  }
  if (abstractType._length > 0) {
    const firstItem = abstractType._first
    if (!firstItem) {
      // All items are deleted: the root still contains tombstones, but no
      // live content from which to infer its type. This happens to the
      // legacy `texts` array after cleanup-legacy empties it.
      return Y.Array
    }

    // Try distinguish between Y.Text and Y.Array
    // Only check the first element, it's unreliable!
    if (
      firstItem.content instanceof Y.ContentString ||
            firstItem.content instanceof Y.ContentFormat
    ) {
      return Y.Text
    }
    return Y.Array
  }

  // Roots loaded from an update are initially AbstractType instances. An
  // empty root has no content to inspect, so default to Y.Array and let
  // Doc.get re-wrap it instead of failing the export.
  return Y.Array
}

export function getYTypeName (value: any): string {
  if (value instanceof Y.Doc) {
    return 'YDoc'
  }
  if (value instanceof Y.Map) {
    return 'YMap'
  }
  if (value instanceof Y.Array) {
    return 'YArray'
  }
  if (value instanceof Y.Text) {
    return 'YText'
  }
  if (value instanceof Y.XmlElement) {
    return 'YXmlElement'
  }
  if (value instanceof Y.XmlFragment) {
    return 'YXmlFragment'
  }
  if (value instanceof Y.AbstractType) {
    return 'YAbstractType'
  }
  console.error('Unknown Yjs type', value)
  throw new Error('Unknown Yjs type')
}

export function isYDoc (value: any): boolean {
  return value instanceof Y.Doc
}

export function isYMap (value: any): boolean {
  return value instanceof Y.Map
}

export function isYArray (value: any): boolean {
  return value instanceof Y.Array
}

export function isYText (value: any): boolean {
  return value instanceof Y.Text
}

export function isYXmlElement (value: any): boolean {
  return value instanceof Y.XmlElement
}

export function isYXmlFragment (value: any): boolean {
  return value instanceof Y.XmlFragment
}

export function isYXmlText (value: any): boolean {
  return value instanceof Y.XmlText
}

/**
 * Check if the value is a Y.AbstractType.
 *
 * **Note: Y.Doc is not a Y.AbstractType.**
 *
 * See also {@link isYShape}
 */
export function isYAbstractType (value: any): boolean {
  return value instanceof Y.AbstractType
}

/**
 * Check if the value is a Yjs type. It includes Y.Doc and Y.AbstractType.
 *
 * See also {@link isYAbstractType}
 */
export function isYShape (value: any): boolean {
  return isYDoc(value) || isYAbstractType(value)
}

export function parseYShape (value: any, { showDelta } = { showDelta: true }): any {
  if (isYDoc(value)) {
    const yDoc = value
    const keys = Array.from(yDoc.share.keys())
    const obj: any = {}
    keys.forEach((key: any) => {
      const value = yDoc.get(key as string)
      const type = guessType(value)
      obj[key as string] = yDoc.get(key as string, type)
    })
    return obj
  }

  if (isYMap(value)) {
    const yMap = value
    const keys = Array.from(yMap.keys())
    const obj: any = {}
    keys.forEach((key: any) => {
      obj[key as string] = yMap.get(key)
    })
    return obj
  }

  if (isYArray(value)) {
    const yArray = value
    const arr = yArray.toArray()
    return arr
  }

  if (isYText(value)) {
    if (showDelta) {
      return value.toDelta()
    }
    return value.toString()
  }

  if (isYXmlElement(value)) {
    return {
      nodeName: value.nodeName,
      attributes: value.getAttributes(),
      'toString()': value.toString()
    }
  }

  if (isYXmlFragment(value)) {
    return value.toJSON()
  }

  if (isYXmlText(value)) {
    if (showDelta) {
      return value.toDelta()
    }
    return value.toString()
  }

  return value
}

export const NATIVE_UNIQ_IDENTIFIER = '$yjs:internal:native$'

export function yShapeToJSON (value: any): any {
  if (!isYShape(value)) {
    return value
  }
  const typeName = getYTypeName(value)

  if (isYDoc(value)) {
    const yDoc = value
    const keys = Array.from(yDoc.share.keys())
    const obj: any = {}
    keys.forEach((key: any) => {
      const val = yDoc.get(key as string)
      const type = guessType(val)
      obj[key as string] = yShapeToJSON(yDoc.get(key as string, type))
    })
    return obj
  }
  if (isYMap(value)) {
    const yMap = value
    const keys = Array.from(yMap.keys())
    const obj: any = {}
    keys.forEach((key: any) => {
      obj[key as string] = yShapeToJSON(yMap.get(key))
    })
    return obj
  }
  if (isYArray(value)) {
    return value.toArray().map((value: any) => yShapeToJSON(value))
  }
  if (isYText(value)) {
    return value.toJSON()
  }
  if (isYXmlElement(value)) {
    return {
      nodeName: value.nodeName,
      attributes: value.getAttributes()
    }
  }
  if (isYXmlFragment(value)) {
    return value.toJSON()
  }
  if (isYAbstractType(value)) {
    console.error('Unsupported Yjs type: ' + typeName, value)
    throw new Error('Unsupported Yjs type: ' + typeName)
  }
  console.error('Unknown Yjs type', value)
  throw new Error('Unknown Yjs type ' + value)
}