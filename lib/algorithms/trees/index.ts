/**
 * Advanced Tree Structures Module
 *
 * - B-trees: Wide trees optimized for disk access
 * - Persistent trees: Immutable trees with efficient version history
 * - Finger trees: O(1) access to ends, O(log n) splits
 * - Van Emde Boas trees: O(log log U) for integer keys
 */

export * from './b-tree';
export * from './persistent-tree';
export * from './finger-tree';
export * from './van-emde-boas';
