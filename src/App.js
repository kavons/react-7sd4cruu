import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  CheckCircle, 
  Plus, 
  Clock, 
  Tag, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  X,
  List,
  History,
  Edit2,
  Filter,
  ArrowRight,
  Settings,
  Check,
  AlertCircle,
  Palette,
  Search,
  Sparkles
} from 'lucide-react';

// --- 常量 ---
// 配色保持明亮，适应新的稍浅深色背景
const AVAILABLE_COLORS = [
  { name: '霓虹红', value: 'bg-red-500' },
  { name: '落日橙', value: 'bg-orange-500' },
  { name: '流金', value: 'bg-amber-400' },
  { name: '柠檬黄', value: 'bg-yellow-400' },
  { name: '极光绿', value: 'bg-green-400' },
  { name: '碧玉', value: 'bg-emerald-400' },
  { name: '青空', value: 'bg-cyan-400' },
  { name: '蔚蓝', value: 'bg-blue-500' },
  { name: '星靛', value: 'bg-indigo-500' },
  { name: '星云紫', value: 'bg-purple-500' },
  { name: '粉红', value: 'bg-pink-500' },
  { name: '玫瑰', value: 'bg-rose-500' },
  { name: '月灰', value: 'bg-gray-400' },
  { name: '板岩', value: 'bg-slate-500' },
];

const INITIAL_CATEGORIES_DATA = [
  { id: 'work', name: '工作', color: 'bg-blue-500' },
  { id: 'personal', name: '生活', color: 'bg-emerald-400' },
  { id: 'study', name: '学习', color: 'bg-purple-500' },
  { id: 'urgent', name: '紧急', color: 'bg-red-500' },
];

const INITIAL_TASKS = [
  {
    id: 1,
    title: '完成项目报告',
    description: '整理Q3季度的销售数据并汇总',
    category: 'work',
    startTime: new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
    endTime: new Date(new Date().setHours(23, 59, 59, 999)).toISOString(),
    completed: false,
  },
  {
    id: 2,
    title: '出差行程',
    description: '前往上海分公司参加会议',
    category: 'work',
    startTime: new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
    endTime: new Date(new Date(new Date().setDate(new Date().getDate() + 2)).setHours(23, 59, 59, 999)).toISOString(),
    completed: false,
  }
];

// --- 辅助函数 ---
const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

const formatDate = (dateString) => {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('zh-CN', options);
};

const getLocalDateStr = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const isTaskActiveOnDay = (task, dayDate) => {
  if (task.completed) return false;
  
  const taskStart = new Date(task.startTime);
  const taskEnd = new Date(task.endTime);
  
  const dayStart = new Date(dayDate);
  dayStart.setHours(0, 0, 0, 0);
  
  const dayEnd = new Date(dayDate);
  dayEnd.setHours(23, 59, 59, 999);
  
  return taskStart <= dayEnd && taskEnd >= dayStart;
};

const getTaskPositionOnDay = (task, dayDate) => {
  const taskStart = new Date(task.startTime);
  const taskEnd = new Date(task.endTime);
  const current = new Date(dayDate);
  
  const isStart = taskStart.toDateString() === current.toDateString();
  const isEnd = taskEnd.toDateString() === current.toDateString();
  
  return { isStart, isEnd };
};

// 判断是否为自定义 Hex 颜色
const isHexColor = (color) => color && color.startsWith('#');

export default function CalendarTodoApp() {
  // --- State 管理 ---
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES_DATA);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  // Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const [editingTask, setEditingTask] = useState(null);
  const [viewMode, setViewMode] = useState('calendar'); 
  
  // 搜索状态
  const [searchQuery, setSearchQuery] = useState('');
  
  // 错误提示状态
  const [formError, setFormError] = useState('');

  // 任务表单
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'work',
    startDate: '',
    endDate: '',
  });

  // 分类表单
  const [newCategoryData, setNewCategoryData] = useState({
    name: '',
    color: 'bg-blue-500' 
  });

  // --- Computed ---
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  
  // 核心修改：生成包含上月、本月、下月的完整42格日历数据
  const calendarDays = useMemo(() => {
    const days = [];
    
    // 1. 上个月的剩余天数填充
    // 获取上个月最后一天是几号
    const prevMonthLastDate = new Date(year, month, 0).getDate();
    // firstDay 是本月1号是周几 (0-6)，如果 firstDay 是 0 (周日)，我们要看日历是从周日还是周一开始
    // 这里假设日历从周日开始，所以需要补充 firstDay 个上月日期
    for (let i = firstDay - 1; i >= 0; i--) {
      const date = new Date(year, month - 1, prevMonthLastDate - i);
      const dayTasks = tasks.filter(t => isTaskActiveOnDay(t, date));
      days.push({ 
        day: date.getDate(), 
        date: date, 
        tasks: dayTasks, 
        isCurrentMonth: false, // 标记非本月
        isPrevMonth: true 
      });
    }

    // 2. 本月天数
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const dayTasks = tasks
        .filter(t => isTaskActiveOnDay(t, date))
        .sort((a, b) => {
          const startA = new Date(a.startTime);
          const startB = new Date(b.startTime);
          if (startA.getTime() !== startB.getTime()) return startA - startB;
          const durA = new Date(a.endTime) - startA;
          const durB = new Date(b.endTime) - startB;
          return durB - durA; 
        });

      days.push({ day: i, date: date, tasks: dayTasks, isCurrentMonth: true });
    }

    // 3. 下个月的开始天数填充
    // 补齐 42 个格子 (6行 x 7列)，保持高度一致
    const totalCells = 42; 
    const remainingCells = totalCells - days.length;
    
    for (let i = 1; i <= remainingCells; i++) {
      const date = new Date(year, month + 1, i);
      const dayTasks = tasks.filter(t => isTaskActiveOnDay(t, date));
      days.push({ 
        day: i, 
        date: date, 
        tasks: dayTasks, 
        isCurrentMonth: false, // 标记非本月
        isNextMonth: true
      });
    }
    
    return days;
  }, [year, month, tasks]);

  const selectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    return tasks.filter(t => isTaskActiveOnDay(t, selectedDate))
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }, [selectedDate, tasks]);

  const completedTasks = useMemo(() => {
    return tasks.filter(t => {
      // 首先筛选已完成的任务
      if (!t.completed) return false;
      
      // 其次根据搜索关键字筛选
      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;
      
      return (
        t.title.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
      );
    }).sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
  }, [tasks, searchQuery]);

  // --- Helpers linked to state ---
  const getCategoryColor = (catId) => {
    return categories.find(c => c.id === catId)?.color || 'bg-slate-600';
  };

  const getCategoryName = (catId) => {
    return categories.find(c => c.id === catId)?.name || '未分类';
  };

  // --- Handlers ---
  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const handleDateClick = (date) => {
    if (date) {
      setSelectedDate(date);
      // 如果点击的是非本月日期，可以选择跳转月份，这里暂保持视图不变，只更新选中日期
      // 也可以开启下面这行代码实现自动跳转：
      // if (date.getMonth() !== month) setCurrentDate(date);
      setViewMode('calendar');
    }
  };

  // Task Handlers
  const handleAddTask = () => {
    setEditingTask(null);
    setFormError('');
    const dateStr = getLocalDateStr(selectedDate);
    setFormData({
      title: '',
      description: '',
      category: categories.length > 0 ? categories[0].id : '',
      startDate: dateStr,
      endDate: dateStr,
    });
    setShowTaskModal(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setFormError('');
    const startObj = new Date(task.startTime);
    const endObj = new Date(task.endTime);
    
    setFormData({
      title: task.title,
      description: task.description,
      category: task.category,
      startDate: getLocalDateStr(startObj),
      endDate: getLocalDateStr(endObj),
    });
    setShowTaskModal(true);
  };

  const saveTask = () => {
    setFormError('');
    if (!formData.title) {
      setFormError('请输入任务标题');
      return;
    }

    const startDateTime = new Date(`${formData.startDate}T00:00:00`);
    const endDateTime = new Date(`${formData.endDate}T23:59:59`);

    if (endDateTime < startDateTime) {
      setFormError("结束日期不能早于开始日期");
      return;
    }

    const newTask = {
      id: editingTask ? editingTask.id : Date.now(),
      title: formData.title,
      description: formData.description,
      category: formData.category,
      startTime: startDateTime.toISOString(),
      endTime: endDateTime.toISOString(),
      completed: editingTask ? editingTask.completed : false,
    };

    if (editingTask) {
      setTasks(tasks.map(t => t.id === editingTask.id ? newTask : t));
    } else {
      setTasks([...tasks, newTask]);
    }
    setShowTaskModal(false);
  };

  const toggleComplete = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
    if (editingTask && editingTask.id === id) setShowTaskModal(false);
  };

  // Category Handlers
  const handleAddCategory = () => {
    if (!newCategoryData.name.trim()) return;
    const newId = `cat_${Date.now()}`;
    const newCategory = {
      id: newId,
      name: newCategoryData.name,
      color: newCategoryData.color
    };
    setCategories([...categories, newCategory]);
    setNewCategoryData({ name: '', color: 'bg-blue-500' });
  };

  const handleDeleteCategory = (catId) => {
    setCategories(categories.filter(c => c.id !== catId));
  };

  // --- Render ---

  return (
    // 主容器：调整背景为 slate-900
    <div className="min-h-screen bg-slate-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-800/20 via-slate-900 to-slate-900 text-slate-100 font-sans flex flex-col md:flex-row overflow-hidden">
      
      {/* Sidebar */}
      <aside className="w-full md:w-40 bg-slate-800/60 backdrop-blur-xl border-r border-slate-700/50 flex-shrink-0 flex flex-col h-auto md:h-screen sticky top-0 z-20">
        <div className="p-4 border-b border-slate-700/50 flex items-center justify-center md:justify-start gap-2">
          <div className="bg-cyan-500/10 p-1.5 rounded-lg border border-cyan-500/20">
            <Sparkles className="w-5 h-5 text-cyan-400 flex-shrink-0" />
          </div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent hidden md:block whitespace-nowrap tracking-wide">待办清单</h1>
        </div>

        <div className="p-3 space-y-2 flex-1">
          <button 
            onClick={() => setViewMode('calendar')}
            className={`w-full flex items-center justify-center md:justify-start gap-2 px-3 py-2.5 rounded-xl transition-all duration-200 ${
              viewMode === 'calendar' 
                ? 'bg-gradient-to-r from-cyan-900/40 to-indigo-900/40 text-cyan-200 border border-cyan-500/30 shadow-[0_0_15px_-3px_rgba(34,211,238,0.25)]' 
                : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-100'
            }`}
            title="日程看板"
          >
            <List className="w-5 h-5 flex-shrink-0" />
            <span className="font-medium text-sm hidden md:block whitespace-nowrap">日历看板</span>
          </button>
          
          <button 
            onClick={() => setViewMode('history')}
            className={`w-full flex items-center justify-center md:justify-start gap-2 px-3 py-2.5 rounded-xl transition-all duration-200 ${
              viewMode === 'history' 
                ? 'bg-gradient-to-r from-purple-900/40 to-pink-900/40 text-purple-200 border border-purple-500/30 shadow-[0_0_15px_-3px_rgba(168,85,247,0.25)]' 
                : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-100'
            }`}
            title="历史记录"
          >
            <History className="w-5 h-5 flex-shrink-0" />
            <span className="font-medium text-sm hidden md:block whitespace-nowrap">时空回溯</span>
          </button>
        </div>

        <div className="p-4 border-t border-slate-700/50">
          <div className="flex items-center justify-between mb-3 px-1">
             <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:block">标签分类</h3>
             <button 
               onClick={() => setShowCategoryModal(true)}
               className="text-slate-400 hover:text-cyan-300 transition-colors p-1 rounded hover:bg-slate-700/50"
               title="管理分类"
             >
               <Settings className="w-4 h-4" />
             </button>
          </div>
          
          <div className="space-y-3 flex flex-col items-center md:items-start overflow-y-auto max-h-48 custom-scrollbar">
            {categories.map(cat => {
              const isHex = isHexColor(cat.color);
              return (
                <div key={cat.id} className="flex items-center gap-2 group w-full" title={cat.name}>
                  <div 
                    className={`w-2 h-2 rounded-full flex-shrink-0 shadow-[0_0_8px] ${!isHex ? cat.color.replace('bg-', 'shadow-') + ' ' + cat.color : ''}`}
                    style={isHex ? { backgroundColor: cat.color, boxShadow: `0 0 8px ${cat.color}` } : {}}
                  ></div>
                  <span className="text-sm text-slate-300 hidden md:block truncate flex-1 group-hover:text-slate-100 transition-colors">{cat.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* 背景星点 */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
          <div className="absolute top-10 left-10 w-1 h-1 bg-white rounded-full opacity-40 shadow-[0_0_4px_white]"></div>
          <div className="absolute top-20 right-40 w-1 h-1 bg-cyan-200 rounded-full opacity-30 shadow-[0_0_4px_cyan]"></div>
          <div className="absolute bottom-40 left-1/3 w-1.5 h-1.5 bg-purple-200 rounded-full opacity-20 shadow-[0_0_6px_purple]"></div>
        </div>

        {/* Header */}
        <header className="bg-slate-800/60 backdrop-blur-md border-b border-slate-700/50 px-6 py-4 flex justify-between items-center shadow-lg z-10 relative">
          {viewMode === 'calendar' ? (
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-50 to-slate-300 bg-clip-text text-transparent">
                {currentDate.getFullYear()}年 {currentDate.getMonth() + 1}月
              </h2>
              <div className="flex bg-slate-700/50 rounded-lg p-1 border border-slate-600/50">
                <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-600 rounded-md text-slate-300 hover:text-white transition-all"><ChevronLeft className="w-5 h-5" /></button>
                <button onClick={handleNextMonth} className="p-1 hover:bg-slate-600 rounded-md text-slate-300 hover:text-white transition-all"><ChevronRight className="w-5 h-5" /></button>
              </div>
            </div>
          ) : (
            <h2 className="text-2xl font-bold text-slate-100">已完成事项</h2>
          )}
          
          <button 
            onClick={handleAddTask}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-400 text-white px-4 py-2 rounded-lg shadow-[0_0_15px_-3px_rgba(59,130,246,0.5)] transition-all active:scale-95 border border-blue-500/50 font-medium"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">新建事项</span>
          </button>
        </header>

        {/* Content Body */}
        <div className="flex-1 overflow-hidden flex flex-col relative z-10">
          
          {/* Calendar View */}
          {viewMode === 'calendar' && (
            <>
              {/* Calendar Grid */}
              <div className="flex-1 overflow-y-auto min-w-0 custom-scrollbar">
                <div className="p-4">
                  <div className="grid grid-cols-7 mb-2 border-b border-slate-600">
                    {['日', '一', '二', '三', '四', '五', '六'].map(day => (
                      <div key={day} className="text-center text-sm font-semibold text-slate-400 py-2">
                        周{day}
                      </div>
                    ))}
                  </div>

                  {/* Grid Container */}
                  <div className="grid grid-cols-7 gap-px bg-slate-600 border border-slate-600 auto-rows-fr rounded-2xl overflow-hidden shadow-2xl">
                    {calendarDays.map((item, index) => (
                      <div 
                        key={index} 
                        onClick={() => handleDateClick(item.date)}
                        className={`
                          min-h-[120px] p-1 transition-all flex flex-col relative
                          ${item.isCurrentMonth ? 'bg-slate-800/40 cursor-pointer hover:bg-slate-700/60' : 'bg-slate-700/20 cursor-pointer hover:bg-slate-700/40'}
                          ${item.date?.toDateString() === selectedDate.toDateString() ? 'bg-cyan-900/20 shadow-[inset_0_0_20px_-5px_rgba(6,182,212,0.15)]' : ''}
                        `}
                      >
                        <>
                          <div className="flex justify-center mb-1">
                            <span className={`text-xs font-medium w-7 h-7 flex items-center justify-center rounded-full transition-all 
                              ${item.date?.toDateString() === new Date().toDateString() 
                                ? 'bg-slate-400 text-white shadow-[0_0_10px_rgba(148,163,184,0.6)]' 
                                : (item.isCurrentMonth ? 'text-slate-400 group-hover:text-slate-200' : 'text-slate-600')
                              }`}>
                              {item.day}
                            </span>
                          </div>
                          
                          <div className="flex flex-col gap-[2px] w-full">
                            {item.tasks.slice(0, 5).map(task => {
                              const { isStart, isEnd } = getTaskPositionOnDay(task, item.date);
                              const catColor = getCategoryColor(task.category);
                              const isHex = isHexColor(catColor);

                              let barStyleClass = 'mx-1 rounded-md';
                              if (isStart && !isEnd) {
                                barStyleClass = 'ml-1 mr-[-1px] rounded-l-md rounded-r-none pr-2 z-10'; 
                              } else if (!isStart && !isEnd) {
                                barStyleClass = 'mx-[-1px] rounded-none px-2 z-10';
                              } else if (!isStart && isEnd) {
                                barStyleClass = 'mr-1 ml-[-1px] rounded-r-md rounded-l-none pl-2 z-10';
                              }

                              return (
                                <div 
                                  key={task.id} 
                                  className={`
                                    h-5 text-[10px] flex items-center relative transition-colors backdrop-blur-sm 
                                    ${item.isCurrentMonth ? 'bg-opacity-80' : 'bg-opacity-40 grayscale-[0.3]'}
                                    ${!isHex ? catColor : ''} 
                                    ${barStyleClass}
                                    text-white shadow-sm border-t border-white/20
                                  `}
                                  style={isHex ? { backgroundColor: catColor } : {}}
                                >
                                  <span className="truncate w-full px-1 font-medium drop-shadow-md">
                                    {task.title}
                                  </span>
                                </div>
                              );
                            })}
                            {item.tasks.length > 5 && (
                              <div className="text-[9px] text-slate-500 text-center mt-1">+{item.tasks.length - 5}</div>
                            )}
                          </div>
                        </>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Day Details Panel */}
              <div className="w-full h-72 bg-slate-800/90 backdrop-blur-xl border-t border-slate-700 flex flex-col shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.5)] z-20 flex-shrink-0">
                <div className="px-6 py-3 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
                  <div>
                    <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                      {selectedDate.getDate()}日 待办
                      <span className="text-xs font-normal text-slate-300 px-2 py-0.5 bg-slate-700 border border-slate-600 rounded-full">
                        {['周日','周一','周二','周三','周四','周五','周六'][selectedDate.getDay()]}
                      </span>
                    </h3>
                  </div>
                  <div className="text-xs text-slate-400 font-mono">{selectedDate.getFullYear()}/{String(selectedDate.getMonth() + 1).padStart(2,'0')}</div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {selectedDateTasks.length === 0 ? (
                      <div className="col-span-full text-center py-8 text-slate-500 flex flex-col items-center justify-center">
                        <Clock className="w-10 h-10 mb-3 opacity-30 text-cyan-400" />
                        <p className="text-sm">今日无待办任务</p>
                        <button onClick={handleAddTask} className="text-cyan-300 text-sm mt-2 hover:text-cyan-200 transition-colors">新建待办任务</button>
                      </div>
                    ) : (
                      selectedDateTasks.map(task => {
                        const isMultiDay = new Date(task.startTime).toDateString() !== new Date(task.endTime).toDateString();
                        const catColor = getCategoryColor(task.category);
                        const isHex = isHexColor(catColor);

                        return (
                          // 卡片背景：slate-700/40
                          <div key={task.id} className="group bg-slate-700/40 border border-slate-600/50 hover:border-cyan-500/40 rounded-xl p-3 shadow-lg hover:shadow-cyan-900/20 hover:bg-slate-700/70 transition-all relative flex flex-col h-full">
                            <div 
                              className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${!isHex ? catColor : ''}`}
                              style={isHex ? { backgroundColor: catColor } : {}}
                            ></div>
                            
                            <div className="flex justify-between items-start pl-3 mb-2">
                              <h4 className="font-semibold text-slate-200 line-clamp-1 pr-2 group-hover:text-white transition-colors">{task.title}</h4>
                              <button 
                                 onClick={() => toggleComplete(task.id)}
                                 className="text-slate-500 hover:text-emerald-400 transition-colors flex-shrink-0"
                                 title="完成"
                              >
                                <CheckCircle className="w-5 h-5" />
                              </button>
                            </div>
                            
                            <div className="flex-1 pl-3">
                              {isMultiDay && (
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mb-1">
                                  <div className="flex items-center gap-1">
                                     <Calendar className="w-3 h-3" />
                                     <span>{formatDate(task.startTime)}</span>
                                  </div>
                                  <ArrowRight className="w-3 h-3 text-slate-500" />
                                  <div className="flex items-center gap-1">
                                     <span>{formatDate(task.endTime)}</span>
                                  </div>
                                </div>
                              )}
                              
                              <div className="flex items-center gap-2 mt-1">
                                <span 
                                  className={`text-[10px] px-2 py-0.5 rounded-md text-white shadow-sm font-medium ${!isHex ? catColor : ''}`}
                                  style={isHex ? { backgroundColor: catColor } : {}}
                                >
                                  {getCategoryName(task.category)}
                                </span>
                              </div>

                              {task.description && <p className="text-xs text-slate-400 line-clamp-2 mt-2 group-hover:text-slate-300">{task.description}</p>}
                            </div>

                            <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-slate-600/50 pl-3 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleEditTask(task)} className="text-xs text-slate-400 hover:text-cyan-400 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-600">
                                <Edit2 className="w-3 h-3" /> 编辑
                              </button>
                              <button onClick={() => deleteTask(task.id)} className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-600">
                                <Trash2 className="w-3 h-3" /> 删除
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* History View */}
          {viewMode === 'history' && (
            <div className="flex-1 overflow-y-auto p-6 md:p-10 max-w-4xl mx-auto w-full custom-scrollbar">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-slate-100 mb-2">历史回顾</h2>
                  <p className="text-slate-400">查看所有已完成的任务成就</p>
                </div>
                
                {/* 搜索框 */}
                <div className="relative w-full md:w-64 group">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-cyan-400 transition-colors" />
                  <input 
                    type="text" 
                    placeholder="搜索标题或备注..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-800/60 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none text-slate-200 placeholder-slate-500 text-sm transition-all"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 rounded-full hover:bg-slate-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {completedTasks.length === 0 ? (
                  <div className="text-center py-20 bg-slate-800/30 rounded-2xl border border-dashed border-slate-700">
                    <p className="text-slate-500">
                      {searchQuery ? '未找到匹配的任务' : '暂无已完成的任务，加油！'}
                    </p>
                  </div>
                ) : (
                  completedTasks.map(task => (
                    <div key={task.id} className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/50 flex items-center gap-4 hover:bg-slate-700/50 hover:border-slate-600 transition-all group">
                      <div className="bg-emerald-500/10 text-emerald-400 p-2 rounded-full flex-shrink-0 border border-emerald-500/20">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-slate-300 line-through decoration-slate-500 truncate group-hover:text-slate-200">{task.title}</h4>
                        <div className="flex flex-wrap gap-2 md:gap-4 text-xs text-slate-500 mt-1">
                          <span>{formatDate(task.startTime)}</span>
                          <span className="flex items-center gap-1">
                            <Tag className="w-3 h-3" /> {getCategoryName(task.category)}
                          </span>
                        </div>
                        {task.description && searchQuery && (
                           <p className="text-xs text-slate-500 mt-1 line-clamp-1">{task.description}</p>
                        )}
                      </div>
                      <button onClick={() => toggleComplete(task.id)} className="text-sm text-cyan-500 hover:text-cyan-400 hover:underline px-3 flex-shrink-0">
                        撤销
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 flex-shrink-0">
              <h3 className="font-bold text-lg text-slate-100">{editingTask ? '编辑事项' : '新建事项'}</h3>
              <button onClick={() => setShowTaskModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
              
              {formError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">标题</label>
                <input 
                  type="text" 
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all text-white placeholder-slate-500"
                  placeholder="准备做什么？"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">开始日期</label>
                  <input 
                    type="date" 
                    value={formData.startDate}
                    onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none text-white color-scheme-dark"
                    style={{colorScheme: 'dark'}}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">结束日期</label>
                  <input 
                    type="date" 
                    value={formData.endDate}
                    onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none text-white"
                    style={{colorScheme: 'dark'}}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">分类</label>
                <select 
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none text-white"
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">备注详情</label>
                <textarea 
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none h-24 resize-none text-white placeholder-slate-500"
                  placeholder="添加更多细节..."
                ></textarea>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-800 border-t border-slate-700 flex justify-end gap-3 flex-shrink-0">
              <button 
                onClick={() => setShowTaskModal(false)}
                className="px-4 py-2 text-slate-400 hover:bg-slate-700 rounded-lg transition-colors hover:text-white"
              >
                取消
              </button>
              <button 
                onClick={saveTask}
                className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg shadow-lg shadow-cyan-900/50 transition-all active:scale-95 font-medium border border-cyan-500/20"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Management Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 flex-shrink-0">
              <h3 className="font-bold text-lg text-slate-100">管理分类标签</h3>
              <button onClick={() => setShowCategoryModal(false)} className="text-slate-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar">
              {/* Add New Category */}
              <div className="bg-slate-700/30 p-4 rounded-xl border border-slate-700 mb-6">
                 <h4 className="text-sm font-bold text-slate-300 mb-3">添加新分类</h4>
                 <div className="space-y-3">
                    <input 
                      type="text" 
                      value={newCategoryData.name}
                      onChange={(e) => setNewCategoryData({...newCategoryData, name: e.target.value})}
                      placeholder="分类名称（如：健身、阅读）"
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none text-sm text-white placeholder-slate-500"
                    />
                    
                    <div className="flex flex-col gap-2">
                       {/* Preset Colors */}
                       <div className="grid grid-cols-7 gap-2">
                        {AVAILABLE_COLORS.map(color => (
                           <button 
                              key={color.value}
                              onClick={() => setNewCategoryData({...newCategoryData, color: color.value})}
                              className={`w-8 h-8 rounded-full ${color.value} flex items-center justify-center transition-transform hover:scale-110 ${newCategoryData.color === color.value ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : ''}`}
                              title={color.name}
                           >
                             {newCategoryData.color === color.value && <Check className="w-4 h-4 text-white drop-shadow-md" />}
                           </button>
                        ))}
                      </div>

                      {/* Custom Color Picker */}
                      <div className="flex items-center gap-3 mt-1 bg-slate-800 p-2 rounded-lg border border-slate-600">
                         <span className="text-xs text-slate-400 font-medium">自定义颜色:</span>
                         <label className="relative cursor-pointer flex items-center gap-2">
                            <input 
                              type="color" 
                              value={isHexColor(newCategoryData.color) ? newCategoryData.color : '#3b82f6'}
                              onChange={(e) => setNewCategoryData({ ...newCategoryData, color: e.target.value })}
                              className="w-8 h-8 p-0 rounded-md border border-slate-600 cursor-pointer overflow-hidden"
                            />
                            <span className="text-xs text-slate-500 font-mono">
                               {isHexColor(newCategoryData.color) ? newCategoryData.color : '点击选择'}
                            </span>
                         </label>
                         
                         {/* Preview Dot for Custom Color if selected */}
                         {isHexColor(newCategoryData.color) && (
                            <div className="ml-auto flex items-center gap-2">
                               <span className="text-xs text-slate-400">选中:</span>
                               <div 
                                 className="w-6 h-6 rounded-full border border-slate-600 shadow-sm" 
                                 style={{ backgroundColor: newCategoryData.color, boxShadow: `0 0 8px ${newCategoryData.color}` }}
                               ></div>
                            </div>
                         )}
                      </div>
                    </div>

                    <button 
                      onClick={handleAddCategory}
                      disabled={!newCategoryData.name.trim()}
                      className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors shadow-lg shadow-cyan-900/50"
                    >
                      添加分类
                    </button>
                 </div>
              </div>

              {/* Existing Categories List */}
              <div>
                <h4 className="text-sm font-bold text-slate-300 mb-3">现有分类</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {categories.map(cat => {
                    const isHex = isHexColor(cat.color);
                    return (
                      <div key={cat.id} className="flex items-center justify-between p-2 hover:bg-slate-700/50 rounded-lg border border-transparent hover:border-slate-600 transition-colors group">
                        <div className="flex items-center gap-3">
                          <div 
                            className={`w-4 h-4 rounded-full shadow-sm ${!isHex ? cat.color : ''}`}
                            style={isHex ? { backgroundColor: cat.color, boxShadow: `0 0 5px ${cat.color}` } : {}}
                          ></div>
                          <span className="font-medium text-slate-300">{cat.name}</span>
                        </div>
                        <button 
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all p-1"
                          title="删除分类"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                  {categories.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-4">暂无分类</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* 全局样式覆盖 */}
      <style>{`
        ::-webkit-calendar-picker-indicator {
          filter: invert(1);
          opacity: 0.6;
          cursor: pointer;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(30, 41, 59, 0.5); 
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(71, 85, 105, 0.8); 
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.8); 
        }
      `}</style>
    </div>
  );
}