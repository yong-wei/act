'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  X,
  Search,
  UserPlus,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Download,
  KeyRound,
} from 'lucide-react';
import { toCsv } from '@/lib/csv-export';

interface Student {
  id: string;
  name: string;
  email: string | null;
  loginName?: string | null;
  studentNumber?: string | null;
  currentClassId?: string | null;
  currentClassName?: string | null;
}

interface ProvisionedCredential {
  loginName: string;
  name: string;
  studentNumber: string;
  initialPassword: string;
}

interface ImportResult {
  success: string[];
  failed: { studentNumber: string; reason: string }[];
  provisionedCredentials?: ProvisionedCredential[];
  school?: {
    id: string;
    name: string;
    prefix: string;
    authTrack: 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS';
  };
  summary: {
    total: number;
    successCount: number;
    failedCount: number;
    provisionedCount?: number;
  };
}

interface AddStudentsModalProps {
  classId: string;
  className: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddStudentsModal({
  classId,
  className,
  isOpen,
  onClose,
  onSuccess,
}: AddStudentsModalProps) {
  if (!isOpen) return null;

  return (
    <AddStudentsModalContent
      key={classId}
      classId={classId}
      className={className}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function AddStudentsModalContent({
  classId,
  className,
  onClose,
  onSuccess,
}: Omit<AddStudentsModalProps, 'isOpen'>) {
  const [activeTab, setActiveTab] = useState<'search' | 'import'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState<string | null>(null);
  const [addedStudents, setAddedStudents] = useState<Set<string>>(new Set());

  // Excel导入状态
  const [isImporting, setIsImporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const activeSearchRequestRef = useRef(0);
  const searchAbortRef = useRef<AbortController | null>(null);

  const fetchStudents = useCallback(async (query: string) => {
    searchAbortRef.current?.abort();
    const requestId = activeSearchRequestRef.current + 1;
    activeSearchRequestRef.current = requestId;
    const controller = new AbortController();
    searchAbortRef.current = controller;
    const trimmedQuery = query.trim();

    if (trimmedQuery.length === 1) {
      setSearchError('请输入至少2个字符');
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const params = new URLSearchParams({ excludeClassId: classId });
    if (trimmedQuery.length >= 2) {
      params.set('q', trimmedQuery);
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/teacher/students/search?${params.toString()}`, {
        signal: controller.signal,
      });
      const data = await res.json();
      if (activeSearchRequestRef.current !== requestId || controller.signal.aborted) return;

      if (!res.ok) {
        setSearchError(data.error || '加载学生名单失败');
        setSearchResults([]);
        return;
      }

      setSearchResults(Array.isArray(data) ? data : []);
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
      if (activeSearchRequestRef.current !== requestId || controller.signal.aborted) return;
      console.error('Search error:', error);
      setSearchError('加载学生名单失败，请重试');
      setSearchResults([]);
    } finally {
      if (activeSearchRequestRef.current === requestId && !controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  }, [classId]);

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'search') return;

    void fetchStudents('');
  }, [activeTab, fetchStudents]);

  // 搜索学生
  const handleSearch = useCallback(async () => {
    await fetchStudents(searchQuery);
  }, [fetchStudents, searchQuery]);

  // 添加学生到班级
  const handleAddStudent = async (student: Student) => {
    setIsAdding(student.id);
    try {
      const res = await fetch(`/api/teacher/classes/${classId}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: student.id }),
      });

      if (res.ok) {
        setAddedStudents(prev => new Set([...Array.from(prev), student.id]));
        // 从搜索结果中移除
        setSearchResults(prev => prev.filter(s => s.id !== student.id));
        onSuccess();
      } else {
        const data = await res.json();
        alert(data.error || '添加失败');
      }
    } catch (error) {
      console.error('Add student error:', error);
      alert('添加失败');
    } finally {
      setIsAdding(null);
    }
  };

  // 处理文件选择
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImportResult(null);
      setImportError(null);
    }
  };

  // 下载导入模板
  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    setImportError(null);
    try {
      const res = await fetch(`/api/teacher/classes/${classId}/students/template`);
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setImportError(data?.error || '模板下载失败');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'students-import-template.xlsx';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Template download error:', error);
      setImportError('模板下载失败，请重试');
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  // 导入Excel
  const handleImport = async () => {
    if (!selectedFile) return;

    setIsImporting(true);
    setImportResult(null);
    setImportError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await fetch(`/api/teacher/classes/${classId}/students/import`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        setImportResult(data);
        if (data.summary?.successCount > 0) {
          onSuccess();
        }
      } else {
        setImportError(data?.error || '导入失败');
      }
    } catch (error) {
      console.error('Import error:', error);
      setImportError('导入失败，请重试');
    } finally {
      setIsImporting(false);
    }
  };

  // 下载外校新生一次性初始密码清单 CSV
  const handleDownloadProvisionedCsv = () => {
    const rows = importResult?.provisionedCredentials ?? [];
    if (rows.length === 0) return;

    const csvBody = toCsv([
      ['姓名', '学号', '登录名', '一次性初始密码'],
      ...rows.map((item) => [
        item.name,
        item.studentNumber,
        item.loginName,
        item.initialPassword,
      ]),
    ]);

    const blob = new Blob([`\uFEFF${csvBody}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `provisioned-student-credentials-${classId}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  // 重置导入状态
  const resetImport = () => {
    setSelectedFile(null);
    setImportResult(null);
    setImportError(null);
  };

  const handleClose = () => {
    setImportResult(null);
    setSelectedFile(null);
    setImportError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-slate-700 p-4">
          <div>
            <h2 className="text-lg font-semibold text-white">添加学生到班级</h2>
            <p className="text-sm text-slate-400">{className}</p>
          </div>
          <button type="button"
            onClick={handleClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 标签页 */}
        <div className="flex border-b border-slate-700">
          <button type="button"
            onClick={() => setActiveTab('search')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'search'
                ? 'border-b-2 border-sky-500 text-sky-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="mr-2 inline h-4 w-4" />
            搜索添加
          </button>
          <button type="button"
            onClick={() => setActiveTab('import')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'import'
                ? 'border-b-2 border-sky-500 text-sky-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="mr-2 inline h-4 w-4" />
            Excel导入
          </button>
        </div>

        {/* 内容区 */}
        <div className="max-h-[60vh] overflow-y-auto p-4">
          {activeTab === 'search' ? (
            <div className="space-y-4">
              {/* 搜索框 */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input aria-label="搜索姓名、账号或学号..."
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchError(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="搜索姓名、账号或学号..."
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 py-2 pl-10 pr-4 text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <button type="button"
                  onClick={handleSearch}
                  disabled={searchQuery.trim().length === 1 || isSearching}
                  className="rounded-lg bg-sky-600 px-4 py-2 font-medium text-white transition hover:bg-sky-500 disabled:opacity-50"
                >
                  {isSearching ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    searchQuery.trim().length >= 2 ? '搜索' : '刷新'
                  )}
                </button>
              </div>

              {/* 搜索提示 */}
              {searchQuery.trim().length === 1 && !searchError && (
                <p className="text-sm text-slate-500">请输入至少2个字符</p>
              )}

              {searchError && (
                <p className="flex items-center gap-2 text-sm text-amber-400">
                  <AlertCircle className="h-4 w-4" />
                  {searchError}
                </p>
              )}

              {/* 搜索结果 */}
              {searchResults.length > 0 ? (
                <div className="space-y-2">
                  {searchResults.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/50 p-3"
                    >
                      <div>
                        <p className="font-medium text-white">{student.name}</p>
                        <p className="text-sm text-slate-400">
                          {student.studentNumber && (
                            <span className="mr-2">学号: {student.studentNumber}</span>
                          )}
                          {student.loginName && (
                            <span className="mr-2">登录名: {student.loginName}</span>
                          )}
                          {student.email && <span>{student.email}</span>}
                        </p>
                        {student.currentClassName && (
                          <p className="text-xs text-amber-400">
                            当前班级: {student.currentClassName}
                          </p>
                        )}
                      </div>
                      <button type="button"
                        onClick={() => handleAddStudent(student)}
                        disabled={isAdding === student.id || addedStudents.has(student.id)}
                        className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {isAdding === student.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : addedStudents.has(student.id) ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            已添加
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-4 w-4" />
                            添加
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                !isSearching && (
                  <div className="py-8 text-center text-slate-500">
                    {searchQuery.trim().length >= 2 ? '未找到匹配的学生' : '暂无可添加的候选学生'}
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Excel导入说明与模板下载 */}
              <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="mb-2 font-medium text-white">Excel批量导入与开通说明</h3>
                    <ul className="space-y-1 text-sm text-slate-400">
                      <li>• 必填列：学号；新开通学生账号必填：姓名（选填：专业、年级、邮箱）</li>
                      <li>• 仅支持 .xlsx 格式，严禁包含任何密码列（教师不设置或重置学生密码）</li>
                      <li>• 已在本校且未入其他教师班级的学生将直接纳入本班</li>
                      <li>• 校内新生自动预绑定统一身份；外校新生一次性生成随机初始密码</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    disabled={isDownloadingTemplate}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-sm font-medium text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50"
                  >
                    {isDownloadingTemplate ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    下载导入模板 (.xlsx)
                  </button>
                </div>
              </div>

              {importError && (
                <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* 文件上传 */}
              {!importResult ? (
                <div className="space-y-4">
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-600 bg-slate-800/30 p-8 transition hover:border-sky-500 hover:bg-slate-800/50">
                    <FileSpreadsheet className="mb-3 h-12 w-12 text-slate-500" />
                    {selectedFile ? (
                      <p className="text-white">{selectedFile.name}</p>
                    ) : (
                      <>
                        <p className="text-white">点击选择Excel文件</p>
                        <p className="mt-1 text-sm text-slate-500">或拖拽文件到此处</p>
                      </>
                    )}
                    <input
                      type="file"
                      accept=".xlsx"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>

                  {selectedFile && (
                    <button type="button"
                      onClick={handleImport}
                      disabled={isImporting}
                      className="w-full rounded-lg bg-sky-600 py-3 font-medium text-white transition hover:bg-sky-500 disabled:opacity-50"
                    >
                      {isImporting ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          正在导入...
                        </span>
                      ) : (
                        '开始导入'
                      )}
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 导入结果摘要 */}
                  <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
                    <h3 className="mb-3 font-medium text-white">导入结果</h3>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-white">
                          {importResult.summary.total}
                        </p>
                        <p className="text-sm text-slate-400">总计</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-emerald-400">
                          {importResult.summary.successCount}
                        </p>
                        <p className="text-sm text-slate-400">成功</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-red-400">
                          {importResult.summary.failedCount}
                        </p>
                        <p className="text-sm text-slate-400">失败</p>
                      </div>
                    </div>
                  </div>

                  {/* 外校新生一次性初始密码凭据 */}
                  {importResult.provisionedCredentials && importResult.provisionedCredentials.length > 0 && (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="flex items-center gap-2 font-medium text-amber-300">
                            <KeyRound className="h-4 w-4" />
                            外校新生一次性初始密码凭据 ({importResult.provisionedCredentials.length})
                          </h4>
                          <p className="mt-1 text-xs text-amber-200/80">
                            初始密码仅在本次展示一次，关闭窗口后将无法再次查看，请及时下载 CSV 分发给学生，并提醒学生登录后在个人中心修改密码。
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadProvisionedCsv}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/30"
                        >
                          <Download className="h-3.5 w-3.5" />
                          下载初始密码清单 (CSV)
                        </button>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-slate-300">
                              <th className="pb-2">姓名</th>
                              <th className="pb-2">学号</th>
                              <th className="pb-2">登录名</th>
                              <th className="pb-2">初始密码</th>
                            </tr>
                          </thead>
                          <tbody>
                            {importResult.provisionedCredentials.map((cred) => (
                              <tr key={cred.loginName} className="border-t border-amber-500/20">
                                <td className="py-1.5 text-white">{cred.name}</td>
                                <td className="py-1.5 text-slate-300">{cred.studentNumber}</td>
                                <td className="py-1.5 font-mono text-sky-300">{cred.loginName}</td>
                                <td className="py-1.5 font-mono text-amber-200">{cred.initialPassword}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* 失败清单 */}
                  {importResult.failed.length > 0 && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                      <h4 className="mb-2 flex items-center gap-2 font-medium text-red-400">
                        <AlertCircle className="h-4 w-4" />
                        未成功导入的学生
                      </h4>
                      <div className="max-h-40 overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-slate-400">
                              <th className="pb-2">学号</th>
                              <th className="pb-2">原因</th>
                            </tr>
                          </thead>
                          <tbody>
                            {importResult.failed.map((item, index) => (
                              <tr key={index} className="border-t border-slate-700">
                                <td className="py-2 text-white">{item.studentNumber}</td>
                                <td className="py-2 text-red-400">{item.reason}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* 成功清单 */}
                  {importResult.success.length > 0 && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
                      <h4 className="mb-2 flex items-center gap-2 font-medium text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        成功导入的学生 ({importResult.success.length})
                      </h4>
                      <p className="text-sm text-slate-400">
                        {importResult.success.join(', ')}
                      </p>
                    </div>
                  )}

                  <button type="button"
                    onClick={resetImport}
                    className="w-full rounded-lg border border-slate-600 py-2 text-white transition hover:bg-slate-800"
                  >
                    继续导入
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 底部 */}
        <div className="border-t border-slate-700 p-4">
          <button type="button"
            onClick={handleClose}
            className="w-full rounded-lg border border-slate-600 py-2 text-white transition hover:bg-slate-800"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
