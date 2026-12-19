pkg load control;

% 1. Root locus for G(s) = K* / [s(s+2)(s+6)] = K* / (s^3 + 8s^2 + 12s)
den = [1, 8, 12, 0];
Kvec = unique([linspace(0, 25, 250), logspace(log10(25), 2.15, 140)])';
M = zeros(length(Kvec), 7);
for i = 1:length(Kvec)
  K = Kvec(i);
  r = roots([1, 8, 12, K]);
  if i == 1
    [~, o] = sort(real(r)); r = r(o);
  else
    prev = [M(i-1,2)+1j*M(i-1,3), M(i-1,4)+1j*M(i-1,5), M(i-1,6)+1j*M(i-1,7)];
    used = false(3, 1); matched = zeros(1, 3);
    for a = 1:3
      bj=0; bd=1e18;
      for b = 1:3
        if ~used(b) && abs(r(b)-prev(a))<bd; bd=abs(r(b)-prev(a)); bj=b; endif
      endfor
      used(bj)=true; matched(a)=r(bj);
    endfor
    r = matched(:);
  endif
  M(i, 1) = K;
  for a = 1:3; M(i, 2*a) = real(r(a)); M(i, 2*a+1) = imag(r(a)); end
endfor
dlmwrite('/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_8/rlocus.csv', M, ',');

% 2. K*=14.625 full T3 vs reduced T2 (time & frequency)
T3 = tf(14.625, conv([1, 6.5], [1, 1.5, 2.25]));
T2 = tf(2.25, [1, 1.5, 2.25]);
t = linspace(0, 8, 1601)';
y3 = step(T3, t); y2 = step(T2, t);
dlmwrite('/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_8/val_steps.csv', [t, y3, y2], ',');

w = logspace(-1, 2, 400)';
[m3, p3] = bode(T3, w); [m2, p2] = bode(T2, w);
dlmwrite('/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_8/val_bode.csv', [w, 20*log10(squeeze(m3)), squeeze(p3), 20*log10(squeeze(m2)), squeeze(p2)], ',');

% 3. Switch A, B, C step responses
TA_lhp = T3 * tf([1/0.8, 1], 1);
TA_rhp = T3 * tf([-1/1.5, 1], 1);
TB_10 = T3;
TB_09 = T3 * tf([1/0.9, 1], [1, 1]);
TB_08 = T3 * tf([1/0.8, 1], [1, 1]);
Tr_6  = T2 * tf(0.75*6, [1, 0.75*6]);
Tr_5  = T2 * tf(0.75*5, [1, 0.75*5]);
Tr_22 = T2 * tf(0.75*2.2, [1, 0.75*2.2]);

S_sw = [t, y3, y2, step(TA_lhp, t), step(TA_rhp, t), step(TB_09, t), step(TB_08, t), step(Tr_6, t), step(Tr_5, t), step(Tr_22, t)];
dlmwrite('/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_8/switches.csv', S_sw, ',');
printf('3-8 Octave data generated OK\n');
