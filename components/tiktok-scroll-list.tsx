// 仿抖音的竖向全屏滑动列表组件。
// 封装了 FlatList + snapToInterval 的逻辑，外部只需要传数据和 renderItem。
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useCallback, useRef, useState } from 'react';
import {
    Dimensions,
    FlatList,
    NativeScrollEvent,
    NativeSyntheticEvent,
    StyleSheet,
    View,
    ViewToken,
} from 'react-native';
import Animated, {
    useAnimatedScrollHandler,
    useSharedValue,
} from 'react-native-reanimated';

// 屏幕高度，用来作为默认的每个 item 高度（即一屏一个 item）。
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList<any>);

// 列表 item 需要至少包含一个 id 字段，其它字段由业务自定义。
export interface TikTokScrollItem {
    id: string | number;
    [key: string]: any;
}

// 组件对外暴露的 Props，支持泛型，以复用到不同的数据结构。
export interface TikTokScrollListProps<T extends TikTokScrollItem> {
    data: T[];
    renderItem: (item: T, index: number, isActive: boolean) => React.ReactElement;
    onItemChange?: (item: T, index: number) => void;
    onLoadMore?: () => void;
    hasMore?: boolean;
    initialIndex?: number;
    itemHeight?: number;
}

// 垂直全屏滑动列表主体实现。
export default function TikTokScrollList<T extends TikTokScrollItem>({
    data,
    renderItem,
    onItemChange,
    onLoadMore,
    hasMore = false,
    initialIndex = 0,
    itemHeight = SCREEN_HEIGHT,
}: TikTokScrollListProps<T>) {
    // 当前激活（位于屏幕中间）的 item 索引。
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    // FlatList 的 ref，用于手动滚动对齐。
    const flatListRef = useRef<FlatList<T>>(null);
    // 滚动的 y 偏移量（目前只存储，方便后续有需要可以做动画）。
    const scrollY = useSharedValue(0);
    const backgroundColor = useThemeColor({}, 'background');

    // 处理滚动事件
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
        },
    });

    // 处理视图变化，检测当前可见的 item（哪个视频在屏幕中心）。
    const onViewableItemsChanged = useCallback(
        ({ viewableItems }: { viewableItems: ViewToken[] }) => {
            if (viewableItems.length > 0) {
                const currentIndex = viewableItems[0].index;
                if (currentIndex !== null && currentIndex !== activeIndex) {
                    setActiveIndex(currentIndex);
                    if (onItemChange && data[currentIndex]) {
                        onItemChange(data[currentIndex], currentIndex);
                    }
                }
            }
        },
        [activeIndex, data, onItemChange]
    );

    // 配置“视图可见性”的规则：当 item 至少 50% 可见并停留 100ms 以上认为可见。
    const viewabilityConfig = {
        itemVisiblePercentThreshold: 50, // 当item 50%可见时触发
        minimumViewTime: 100, // 最小可见时间
    };

    const viewabilityConfigCallbackPairs = useRef([
        { viewabilityConfig, onViewableItemsChanged },
    ]);

    // 处理滚动结束，确保对齐到最近的item
    const onMomentumScrollEnd = useCallback(
        (event: NativeSyntheticEvent<NativeScrollEvent>) => {
            const offsetY = event.nativeEvent.contentOffset.y;
            const index = Math.round(offsetY / itemHeight);
            const targetOffset = index * itemHeight;

            // 平滑滚动到最近的item
            flatListRef.current?.scrollToOffset({
                offset: targetOffset,
                animated: true,
            });

            // 如果接近底部，触发加载更多
            const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
            const isCloseToBottom =
                contentOffset.y + layoutMeasurement.height >= contentSize.height - itemHeight * 0.5;

            if (isCloseToBottom && hasMore && onLoadMore) {
                onLoadMore();
            }
        },
        [itemHeight, hasMore, onLoadMore]
    );

    // 渲染每个item
    const renderItemWithActive = useCallback(
        ({ item, index }: { item: T; index: number }) => {
            const isActive = index === activeIndex;
            return (
                <View style={[styles.itemContainer, { height: itemHeight }]}>
                    {renderItem(item, index, isActive)}
                </View>
            );
        },
        [activeIndex, itemHeight, renderItem]
    );

    // 获取item的布局信息
    const getItemLayout = useCallback(
        (_: any, index: number) => ({
            length: itemHeight,
            offset: itemHeight * index,
            index,
        }),
        [itemHeight]
    );

    // Key extractor
    const keyExtractor = useCallback((item: T) => String(item.id), []);

    return (
        <AnimatedFlatList
            ref={flatListRef}
            data={data}
            renderItem={renderItemWithActive}
            keyExtractor={keyExtractor}
            getItemLayout={getItemLayout}
            onScroll={scrollHandler}
            onMomentumScrollEnd={onMomentumScrollEnd}
            scrollEventThrottle={16}
            pagingEnabled={false}
            snapToInterval={itemHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            viewabilityConfigCallbackPairs={viewabilityConfigCallbackPairs.current}
            initialScrollIndex={initialIndex}
            style={[styles.container, { backgroundColor }]}
            contentContainerStyle={styles.contentContainer}
            removeClippedSubviews={true}
            maxToRenderPerBatch={3}
            windowSize={5}
        />
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    contentContainer: {
        flexGrow: 1,
    },
    itemContainer: {
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
