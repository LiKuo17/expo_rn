// 仿抖音首页的视频流页面，使用 TikTokScrollList + CommentModal 组合实现。
import CommentModal from '@/components/comment-modal';
import { ThemedText } from '@/components/themed-text';
import TikTokScrollList, { TikTokScrollItem } from '@/components/tiktok-scroll-list';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Dimensions, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 一条评论的数据结构（用于评论弹窗）。
interface Comment {
    id: string;
    username: string;
    avatar?: string;
    content: string;
    likes: number;
    time: string;
    isLiked?: boolean;
}

// 每个视频流 item 的数据结构。
interface FeedItem extends TikTokScrollItem {
    id: number;
    username: string;
    avatar?: string;
    description: string;
    videoUrl?: string;
    color: string;
    likes: number;
    comments: number;
    shares: number;
    favorites: number;
    commentsList: string[];
    fullComments?: Comment[];
}

// 生成示例数据：包含用户、描述、互动数据以及评论列表。
const generateMockData = (count: number, startId: number = 1): FeedItem[] => {
    const colors = [
        '#1a1a2e',
        '#16213e',
        '#0f3460',
        '#533483',
        '#2d3561',
        '#1e3c72',
        '#2c3e50',
        '#34495e',
        '#2c2c54',
        '#40407a',
    ];

    const usernames = [
        '@挖机出租赖仔',
        '@美食小达人',
        '@旅行日记',
        '@搞笑日常',
        '@音乐分享',
        '@宠物萌宠',
        '@健身教练',
        '@美妆教程',
        '@游戏解说',
        '@生活记录',
    ];

    const descriptions = [
        '今天天气真好，出来晒晒太阳',
        '分享一个超好用的生活小技巧',
        '这个视频一定要看到最后！',
        '你们觉得怎么样？',
        '记得点赞关注哦～',
        '今天心情不错，拍个视频',
        '这个真的太有趣了',
        '大家快来围观',
        '第一次尝试，有点紧张',
        '生活就是要记录美好瞬间',
    ];

    const commentsList = [
        ['看得出来很用心', '适才相戏耳', '看海老师'],
        ['太棒了！', '学到了', '666'],
        ['哈哈哈', '笑死我了', '太有趣了'],
        ['支持支持', '继续加油', '期待更新'],
        ['这个不错', '收藏了', '分享给朋友'],
    ];

    const commentContents = [
        ['看得出来很用心', '适才相戏耳', '看海老师', '这个视频太棒了！', '学到了学到了'],
        ['太棒了！', '学到了', '666', '支持支持', '继续加油'],
        ['哈哈哈', '笑死我了', '太有趣了', '这个真的绝了', '收藏了'],
        ['支持支持', '继续加油', '期待更新', '太厉害了', '点赞点赞'],
        ['这个不错', '收藏了', '分享给朋友', '学到了', '666'],
    ];

    const commentUsers = [
        ['用户A', '用户B', '用户C', '用户D', '用户E'],
        ['小明', '小红', '小李', '小王', '小张'],
        ['路人甲', '路人乙', '路人丙', '路人丁', '路人戊'],
        ['网友1', '网友2', '网友3', '网友4', '网友5'],
        ['粉丝A', '粉丝B', '粉丝C', '粉丝D', '粉丝E'],
    ];

    return Array.from({ length: count }, (_, i) => {
        // 这里使用 commentContents.length 来保证不会越界
        const baseIndex = i % commentContents.length;
        const commentCount = Math.floor(Math.random() * 10000) + 100;
        const fullComments: Comment[] = commentContents[baseIndex].map((content, idx) => ({
            id: `${startId + i}-${idx}`,
            username: commentUsers[baseIndex][idx] || `用户${idx + 1}`,
            content,
            likes: Math.floor(Math.random() * 1000),
            time: idx === 0 ? '刚刚' : `${idx + 1}分钟前`,
            isLiked: Math.random() > 0.7,
        }));

        return {
            id: startId + i,
            username: usernames[baseIndex],
            description: descriptions[baseIndex],
            color: colors[baseIndex],
            likes: Math.floor(Math.random() * 500000) + 10000,
            comments: commentCount,
            shares: Math.floor(Math.random() * 300000) + 5000,
            favorites: Math.floor(Math.random() * 50000) + 1000,
            commentsList: commentsList[baseIndex],
            fullComments,
        };
    });
};

// 交互按钮组件
function ActionButton({
    icon,
    count,
    onPress,
    color = '#FFFFFF',
    showCount = true,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    count?: number;
    onPress: () => void;
    color?: string;
    showCount?: boolean;
}) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePress = () => {
        scale.value = withSequence(
            withSpring(1.2, { damping: 2 }),
            withSpring(1, { damping: 2 })
        );
        onPress();
    };

    const formatCount = (num: number) => {
        if (num >= 10000) {
            return (num / 10000).toFixed(1) + '万';
        }
        return num.toString();
    };

    return (
        <TouchableOpacity onPress={handlePress} style={styles.actionButton}>
            <Animated.View style={animatedStyle}>
                <Ionicons name={icon} size={32} color={color} />
            </Animated.View>
            {showCount && count !== undefined && (
                <ThemedText style={styles.actionCount}>{formatCount(count)}</ThemedText>
            )}
        </TouchableOpacity>
    );
}

// 优化头像组件 - 带渐变边框效果
function Avatar({ size = 40, borderWidth = 2 }: { size?: number; borderWidth?: number }) {
    const avatarColors = [
        ['#FF6B6B', '#4ECDC4'],
        ['#45B7D1', '#96CEB4'],
        ['#FFEAA7', '#FDCB6E'],
        ['#DDA0DD', '#98D8C8'],
        ['#74B9FF', '#0984E3'],
    ];
    const colorIndex = Math.floor(Math.random() * avatarColors.length);
    const [startColor, endColor] = avatarColors[colorIndex];

    return (
        <View style={[styles.avatarWrapper, { width: size, height: size }]}>
            {/* 外层渐变边框效果 */}
            <View
                style={[
                    styles.avatarOuter,
                    {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        backgroundColor: startColor,
                    },
                ]}>
                {/* 内层边框 */}
                <View
                    style={[
                        styles.avatarGradient,
                        {
                            width: size - borderWidth * 2,
                            height: size - borderWidth * 2,
                            borderRadius: (size - borderWidth * 2) / 2,
                            backgroundColor: endColor,
                        },
                    ]}>
                    {/* 头像内容 */}
                    <View
                        style={[
                            styles.avatarInner,
                            {
                                width: size - borderWidth * 2 - 4,
                                height: size - borderWidth * 2 - 4,
                                borderRadius: (size - borderWidth * 2 - 4) / 2,
                            },
                        ]}>
                        <Ionicons name="person" size={size * 0.5} color="#FFFFFF" />
                    </View>
                </View>
            </View>
        </View>
    );
}

export default function FeedScreen() {
    const [data, setData] = useState<FeedItem[]>(generateMockData(20));
    const [currentIndex, setCurrentIndex] = useState(0);
    const [likedItems, setLikedItems] = useState<Set<number>>(new Set());
    const [commentModalVisible, setCommentModalVisible] = useState(false);
    const [currentComments, setCurrentComments] = useState<Comment[]>([]);
    const [currentCommentCount, setCurrentCommentCount] = useState(0);
    const backgroundColor = useThemeColor({}, 'background');

    // 处理item切换
    const handleItemChange = (item: FeedItem, index: number) => {
        setCurrentIndex(index);
    };

    // 加载更多数据
    const handleLoadMore = () => {
        const newData = generateMockData(10, data.length + 1);
        setData((prev) => [...prev, ...newData]);
    };

    // 处理点赞
    const handleLike = (item: FeedItem) => {
        setLikedItems((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(item.id)) {
                newSet.delete(item.id);
            } else {
                newSet.add(item.id);
            }
            return newSet;
        });
    };

    // 处理评论按钮点击
    const handleCommentPress = (item: FeedItem) => {
        setCurrentComments(item.fullComments || []);
        setCurrentCommentCount(item.comments);
        setCommentModalVisible(true);
    };

    // 处理添加评论
    const handleAddComment = (content: string) => {
        const newComment: Comment = {
            id: `new-${Date.now()}`,
            username: '我',
            content,
            likes: 0,
            time: '刚刚',
            isLiked: false,
        };
        setCurrentComments((prev) => [newComment, ...prev]);
        setCurrentCommentCount((prev) => prev + 1);
    };

    // 渲染每个item
    const renderItem = (item: FeedItem, index: number, isActive: boolean) => {
        const isLiked = likedItems.has(item.id);

        return (
            <View style={[styles.item, { backgroundColor: item.color }]}>
                {/* 主要内容区域 */}
                <View style={styles.contentArea}>
                    {/* 左侧：用户信息和描述 */}
                    <View style={styles.leftContent}>
                        <View style={styles.userInfo}>
                            <View style={styles.avatarContainer}>
                                <Avatar size={40} borderWidth={2} />
                            </View>
                            <ThemedText style={styles.username}>{item.username}</ThemedText>
                        </View>

                        <ThemedText style={styles.description}>{item.description}</ThemedText>

                        {/* 警告文字 */}
                        {index === 0 && (
                            <ThemedText style={styles.warning}>
                                该行为存在风险，请勿轻易模仿
                            </ThemedText>
                        )}

                        {/* 评论列表 */}
                        <View style={styles.commentsContainer}>
                            {item.commentsList.map((comment, idx) => (
                                <View key={idx} style={styles.commentItem}>
                                    <ThemedText style={styles.commentText}>
                                        <ThemedText style={styles.commentUser}>@{item.username.split('@')[1]}</ThemedText>{' '}
                                        {comment}
                                    </ThemedText>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* 右侧：交互按钮 */}
                    <View style={styles.rightActions}>
                        <ActionButton
                            icon="add-circle"
                            onPress={() => { }}
                            color="#FF3040"
                            showCount={false}
                        />
                        <ActionButton
                            icon={isLiked ? 'heart' : 'heart-outline'}
                            count={item.likes + (isLiked ? 1 : 0)}
                            onPress={() => handleLike(item)}
                            color={isLiked ? '#FF3040' : '#FFFFFF'}
                        />
                        <ActionButton
                            icon="chatbubble-outline"
                            count={item.comments}
                            onPress={() => handleCommentPress(item)}
                        />
                        <ActionButton
                            icon="star-outline"
                            count={item.favorites}
                            onPress={() => { }}
                        />
                        <ActionButton
                            icon="share-outline"
                            count={item.shares}
                            onPress={() => { }}
                        />
                        <View style={styles.avatarButton}>
                            <Avatar size={36} borderWidth={2} />
                        </View>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: '#000000' }]}>
            {/* 顶部导航栏 */}
            <View style={styles.topBar}>
                <View style={styles.topBarLeft}>
                    {/* <ThemedText style={styles.time}>14:22</ThemedText> */}
                    {/* <Ionicons name="wifi" size={16} color="#FFFFFF" style={styles.topBarIcon} /> */}
                </View>
                <View style={styles.topBarCenter}>
                    {['团购', '上海', '热点', '直播', '关注', '推荐'].map((tab, idx) => (
                        <TouchableOpacity key={tab} style={styles.tab}>
                            <ThemedText
                                style={[
                                    styles.tabText,
                                    idx === 5 && styles.tabTextActive,
                                ]}>
                                {tab}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </View>
                <View style={styles.topBarRight}>
                    <Ionicons name="search" size={20} color="#FFFFFF" />
                    {/* <ThemedText style={styles.battery}>45</ThemedText> */}
                    {/* <Ionicons name="battery-half" size={16} color="#FFFFFF" /> */}
                </View>
            </View>

            <TikTokScrollList
                data={data}
                renderItem={renderItem}
                onItemChange={handleItemChange}
                onLoadMore={handleLoadMore}
                hasMore={true}
                initialIndex={0}
            />

            {/* 评论弹窗 */}
            <CommentModal
                visible={commentModalVisible}
                onClose={() => setCommentModalVisible(false)}
                comments={currentComments}
                commentCount={currentCommentCount}
                onAddComment={handleAddComment}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    topBar: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 50 : 20,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        zIndex: 100,
    },
    topBarLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    time: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    topBarIcon: {
        marginLeft: 4,
    },
    topBarCenter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
        justifyContent: 'center',
    },
    tab: {
        paddingHorizontal: 4,
    },
    tabText: {
        color: '#FFFFFF',
        fontSize: 14,
        opacity: 0.6,
    },
    tabTextActive: {
        opacity: 1,
        fontWeight: 'bold',
    },
    topBarRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    battery: {
        color: '#FFFFFF',
        fontSize: 12,
    },
    item: {
        width: '100%',
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: Platform.OS === 'ios' ? 100 : 80,
    },
    contentArea: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    leftContent: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    avatarContainer: {
        marginRight: 8,
    },
    avatarWrapper: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarOuter: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 2,
    },
    avatarGradient: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 2,
    },
    avatarInner: {
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    username: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    description: {
        color: '#FFFFFF',
        fontSize: 15,
        marginBottom: 8,
        lineHeight: 20,
    },
    warning: {
        color: '#FFD700',
        fontSize: 12,
        marginBottom: 12,
        opacity: 0.9,
    },
    commentsContainer: {
        marginTop: 8,
    },
    commentItem: {
        marginBottom: 6,
    },
    commentText: {
        color: '#FFFFFF',
        fontSize: 13,
        lineHeight: 18,
    },
    commentUser: {
        fontWeight: '600',
    },
    rightActions: {
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 24,
        marginLeft: 16,
    },
    actionButton: {
        alignItems: 'center',
        gap: 4,
    },
    actionCount: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
    },
    avatarButton: {
        marginTop: 8,
    },
});
