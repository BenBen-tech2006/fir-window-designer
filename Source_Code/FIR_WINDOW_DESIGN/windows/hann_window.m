
function w = hann_window(N)
% HANN_WINDOW
% Tao cua so Hann

    if ~isscalar(N) || ~isfinite(N) || N < 2 || N ~= floor(N)
        error('N phai la so nguyen >= 2');
    end

    n = 0:N-1;

    w = 0.5 - 0.5*cos(2*pi*n/(N-1));

end
