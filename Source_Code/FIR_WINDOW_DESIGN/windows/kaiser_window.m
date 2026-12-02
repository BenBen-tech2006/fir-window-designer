
function w = kaiser_window(N, beta)
% KAISER_WINDOW
% Tao cua so Kaiser
%
% Dau vao:
%   N: So he so
%   beta: Tham so Kaiser
%
% Dau ra:
%   w: Mang he so cua so

    if ~isscalar(N) || ~isfinite(N) || N < 2 || N ~= floor(N)
        error('N phai la so nguyen >= 2');
    end

    if ~isscalar(beta) || ~isfinite(beta) || beta < 0
        error('Beta phai la so huu han va >= 0');
    end

    n = 0:N-1;

    x = 2*n/(N-1) - 1;

    numerator = besseli(0, beta*sqrt(max(0,1-x.^2)));

    denominator = besseli(0,beta);

    w = numerator/denominator;

end
