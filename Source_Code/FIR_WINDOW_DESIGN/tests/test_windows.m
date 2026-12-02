
clc;
clear;

N = 51;
beta = 8.6;

% Danh sach ten cua so
window_names = {
    'Rectangular'
    'Hamming'
    'Hann'
    'Blackman'
    'Kaiser'
};

% Tao cac cua so
windows = {
    rectangular_window(N)
    hamming_window(N)
    hann_window(N)
    blackman_window(N)
    kaiser_window(N,beta)
};

fprintf('\n===== WINDOW TEST =====\n');

for k = 1:length(windows)

    w = windows{k};

    % Kiem tra so he so
    test_length = length(w) == N;

    % Kiem tra gia tri hop le
    test_finite = all(isfinite(w));

    % Kiem tra doi xung
    test_symmetry = max(abs(w-fliplr(w))) < 1e-12;

    % Kiem tra gia tri nam trong [0,1]
    test_range = all(w >= -1e-12 & w <= 1+1e-12);

    % Tong hop
    passed = test_length && ...
             test_finite && ...
             test_symmetry && ...
             test_range;

    if passed
        fprintf('%s: PASS\n',window_names{k});
    else
        fprintf('%s: FAIL\n',window_names{k});
    end

end

fprintf('========================\n');
