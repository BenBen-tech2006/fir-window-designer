function w = get_window(window_name, N, beta)
% GET_WINDOW: Chon cua so cho bo loc FIR
%
% Inputs:
%   window_name : Ten cua so
%   N           : So he so loc
%   beta        : Tham so Kaiser
%
% Output:
%   w           : Vector cua so

    if nargin < 3
        beta = 8.6;
    end

    switch lower(window_name)

        case 'rectangular'
            w = rectangular_window(N);

        case 'hamming'
            w = hamming_window(N);

        case 'hann'
            w = hann_window(N);

        case 'blackman'
            w = blackman_window(N);

        case 'kaiser'
            w = kaiser_window(N, beta);

        otherwise
            error('Loai cua so khong hop le!');
    end

    w = w(:).';  % Chuyen thanh vector hang

end